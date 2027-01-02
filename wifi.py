#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
لوحة تحكم الواي فاي — Huawei HiLink (B636 وما شابه)

ملف واحد، بايثون 3 بس (مكتبة قياسية، مفيش pip).
بيشغّل صفحة ويب صغيرة على جهازك وبيتكلم هو مع الراوتر
(192.168.8.1) من ناحية السيرفر، فالـ CORS مش مشكلة خالص.

    python3 wifi_panel.py

بعدين افتح من الموبايل:  http://<IP-الكمبيوتر>:8080
"""

import argparse
import base64
import hashlib
import hmac
import http.cookiejar
import http.server
import json
import os
import re
import secrets
import socket
import subprocess
import socketserver
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta

VERSION = "1.0"
DEFAULT_ROUTER = "http://192.168.8.1"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

ARABIC_DAYS = ["الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت", "الحد"]


# ---------------------------------------------------------------- errors

class RouterError(Exception):
    """خطأ جاي من الراوتر (كود HiLink) أو من الشبكة."""

    def __init__(self, message, code=None, path=None):
        Exception.__init__(self, message)
        self.message = message
        self.code = code
        self.path = path

    def __str__(self):
        if self.code:
            return "%s (كود %s)" % (self.message, self.code)
        return self.message


ERROR_TEXT = {
    100001: "خطأ غير معروف في الراوتر",
    100002: "الراوتر مش بيدعم الأمر ده",
    100003: "محتاج تسجيل دخول تاني",
    100004: "الراوتر مشغول، جرّب بعد لحظة",
    100005: "صيغة الطلب غلط",
    100006: "قيمة غلط في الطلب",
    108001: "اسم المستخدم غلط",
    108002: "الباسورد غلط",
    108003: "فيه جلسة مفتوحة بالفعل",
    108006: "اسم المستخدم أو الباسورد غلط",
    108007: "عدد محاولات الدخول زاد، استنى شوية",
    115002: "لازم تغيّر باسورد الراوتر الأول من صفحته",
    125002: "الجلسة انتهت (CSRF)، بنعيد المحاولة",
    125003: "توكن الجلسة غلط",
}


# ---------------------------------------------------------------- xml helpers

def _strip_ns(tag):
    return tag.split("}", 1)[-1] if "}" in tag else tag


def _el_to_obj(el):
    kids = list(el)
    if not kids:
        return (el.text or "").strip()
    out = {}
    for child in kids:
        key = _strip_ns(child.tag)
        val = _el_to_obj(child)
        if key in out:
            if not isinstance(out[key], list):
                out[key] = [out[key]]
            out[key].append(val)
        else:
            out[key] = val
    return out


def xml_to_obj(text):
    text = (text or "").strip()
    if not text:
        return {}
    if text.startswith("{"):
        try:
            return json.loads(text)
        except ValueError:
            pass
    if text.lower().startswith("<!doctype") or text.lower().startswith("<html"):
        return {"__html__": True}
    try:
        root = ET.fromstring(text.encode("utf-8"))
    except ET.ParseError:
        return {"__raw__": text}
    return _el_to_obj(root)


def _fill(parent, data):
    for key, val in data.items():
        if isinstance(val, list):
            for item in val:
                _fill(parent, {key: item})
        elif isinstance(val, dict):
            _fill(ET.SubElement(parent, key), val)
        elif val is None:
            ET.SubElement(parent, key)
        else:
            ET.SubElement(parent, key).text = str(val)


def obj_to_xml(data, root="request"):
    el = ET.Element(root)
    _fill(el, data)
    body = ET.tostring(el, encoding="utf-8").decode("utf-8")
    return '<?xml version="1.0" encoding="UTF-8"?>' + body


def as_list(val):
    if val is None or val == "":
        return []
    if isinstance(val, list):
        return val
    return [val]


def num(val, default=0):
    try:
        return int(str(val).strip())
    except (TypeError, ValueError):
        return default


# ---------------------------------------------------------------- router client

class HiLink(object):
    """عميل HiLink: تسجيل دخول + GET/POST على /api/... مع كوكيز وتوكن."""

    def __init__(self, base=DEFAULT_ROUTER, username="admin", password="", timeout=10):
        self.base = (base or DEFAULT_ROUTER).rstrip("/")
        self.username = username or "admin"
        self.password = password or ""
        self.timeout = timeout
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.token = None
        self.logged_in = False
        self.login_method = None
        self.last_error = None
        self.lock = threading.RLock()

    # -- low level -------------------------------------------------
    def _url(self, path):
        if path.startswith("http"):
            return path
        return self.base + "/" + path.lstrip("/")

    def _request(self, method, path, body=None, headers=None, retry=True):
        req = urllib.request.Request(self._url(path), data=body, method=method)
        req.add_header("User-Agent", UA)
        req.add_header("Accept", "*/*")
        hdrs = {}
        if self.token:
            hdrs["__RequestVerificationToken"] = self.token
        if headers:
            hdrs.update(headers)
        for key, val in hdrs.items():
            req.add_header(key, val)
        try:
            resp = self.opener.open(req, timeout=self.timeout)
            raw = resp.read()
            rh = resp.headers
            status = resp.getcode()
        except urllib.error.HTTPError as exc:
            raw = exc.read()
            rh = exc.headers
            status = exc.code
        except (urllib.error.URLError, socket.timeout, OSError) as exc:
            raise RouterError("مش قادر أوصل للراوتر على %s — اتأكد إنك على نفس شبكة الواي فاي" % self.base)

        new_token = rh.get("__RequestVerificationToken") if rh else None
        if new_token:
            self.token = new_token.strip()
        text = raw.decode("utf-8", "replace")
        data = xml_to_obj(text)
        if status >= 400 and not data.get("error"):
            raise RouterError("الراوتر رد بكود HTTP %s على %s" % (status, path), path=path)
        if isinstance(data, dict) and "__html__" in data:
            raise RouterError("الراوتر رجّع صفحة ويب بدل البيانات — الأمر غير مدعوم على النسخة دي", code=100002, path=path)
        if isinstance(data, dict) and "error" in data:
            err = data.get("error") or {}
            code = num(err.get("code") if isinstance(err, dict) else err, 0)
            if retry and code in (125002, 125003):
                self.refresh_token()
                return self._request(method, path, body, headers, retry=False)
            raise RouterError(ERROR_TEXT.get(code, "الراوتر رفض الطلب"), code=code, path=path)
        if isinstance(data, dict) and "response" in data:
            data = data["response"]
            if isinstance(data, str):
                return {"__text__": data}
        return data if isinstance(data, dict) else {}

    def get(self, path):
        return self._request("GET", path)

    def post(self, path, data):
        body = obj_to_xml(data)
        return self._request("POST", path, body.encode("utf-8"),
                             {"Content-Type": "application/xml; charset=UTF-8"})

    # -- session ---------------------------------------------------
    def refresh_token(self):
        try:
            info = self._request("GET", "api/webserver/SesTokInfo", retry=False)
            tok = info.get("TokInfo")
            if tok:
                self.token = tok.strip()
                return True
        except RouterError:
            pass
        try:
            req = urllib.request.Request(self._url("/"))
            req.add_header("User-Agent", UA)
            resp = self.opener.open(req, timeout=self.timeout)
            html = resp.read().decode("utf-8", "replace")
            m = re.search(r'name="csrf_token"\s+content="(\S+)"', html)
            if m:
                self.token = m.group(1)
                return True
        except Exception:
            pass
        return False

    def _login_base64(self, password_type):
        data = {
            "Username": self.username,
            "Password": base64.b64encode(self.password.encode("utf-8")).decode("ascii"),
            "password_type": password_type,
        }
        return self.post("api/user/login", data)

    def _login_sha256(self):
        inner = base64.b64encode(hashlib.sha256(self.password.encode("utf-8")).hexdigest().encode("ascii")).decode("ascii")
        concentrated = self.username + inner + (self.token or "")
        outer = base64.b64encode(hashlib.sha256(concentrated.encode("utf-8")).hexdigest().encode("ascii")).decode("ascii")
        data = {"Username": self.username, "Password": outer, "password_type": 4}
        return self.post("api/user/login", data)

    def _login_scram(self):
        first = secrets.token_hex(32)
        chal = self.post("api/user/challenge_login", {"username": self.username, "firstnonce": first, "mode": 1})
        salt = bytes.fromhex((chal.get("salt") or "").strip())
        iters = num(chal.get("iterations"), 4096)
        server_nonce = (chal.get("servernonce") or "").strip()
        if not salt or not server_nonce:
            raise RouterError("الراوتر مش بيرد بتحدي SCRAM صالح")
        auth_msg = ("%s,%s,%s" % (first, server_nonce, server_nonce)).encode()
        salted = hashlib.pbkdf2_hmac("sha256", self.password.encode("utf-8"), salt, iters, 32)
        client_key = hmac.new(b"Client Key", salted, hashlib.sha256).digest()
        stored_key = hashlib.sha256(client_key).digest()
        client_sig = hmac.new(auth_msg, stored_key, hashlib.sha256).digest()
        proof = bytes(a ^ b for a, b in zip(client_key, client_sig)).hex()
        res = self.post("api/user/authentication_login", {"clientproof": proof, "finalnonce": server_nonce})
        sig = (res.get("serversignature") or "").strip() if isinstance(res, dict) else ""
        if sig:
            server_key = hmac.new(b"Server Key", salted, hashlib.sha256).digest()
            expect = hmac.new(auth_msg, server_key, hashlib.sha256).hexdigest()
            if not hmac.compare_digest(sig, expect):
                raise RouterError("الراوتر مش متأكد من نفسه (server signature غلط)")
        return res

    def login(self):
        """بنجرب كل طرق الدخول المعروفة لحد ما واحدة تنجح."""
        with self.lock:
            if not self.password:
                raise RouterError("محتاج باسورد الراوتر الأول")
            self.refresh_token()
            state = {}
            try:
                state = self.get("api/user/state-login") or {}
            except RouterError:
                state = {}
            ptype = num(state.get("password_type"), 0)
            extern = str(state.get("extern_password_type") or "").strip()

            attempts = []
            if extern == "1" or ptype == 4:
                attempts.append(("SCRAM", self._login_scram))
                attempts.append(("SHA256", self._login_sha256))
            attempts.append(("BASE64", lambda: self._login_base64(ptype if ptype in (0, 3) else 0)))
            last = None
            for name, fn in attempts:
                try:
                    fn()
                    self.logged_in = True
                    self.login_method = name
                    self.last_error = None
                    if not self.token:
                        self.refresh_token()
                    return True
                except RouterError as exc:
                    if exc.code == 108003:  # فيه جلسة مفتوحة بالفعل = إحنا داخلين
                        self.logged_in = True
                        self.login_method = name
                        return True
                    last = exc
                    if exc.code in (108001, 108002, 108006, 108007, 115002):
                        # الباسورد نفسه غلط — مفيش فايدة من طريقة تانية
                        break
                    self.refresh_token()
            self.logged_in = False
            self.last_error = str(last) if last else "فشل الدخول"
            raise last or RouterError("فشل الدخول للراوتر")

    def logout(self):
        try:
            self.post("api/user/logout", {"Logout": 1})
        except RouterError:
            pass
        self.logged_in = False

    def ensure(self):
        if not self.logged_in:
            self.login()
        return True

    # -- endpoints -------------------------------------------------
    def device_information(self):
        return self.get("api/device/information")

    def monitoring_status(self):
        return self.get("api/monitoring/status")

    def signal_info(self):
        return self.get("api/device/signal")

    def host_list(self):
        data = self.get("api/wlan/host-list")
        hosts = data.get("Hosts") or {}
        return as_list(hosts.get("Host") if isinstance(hosts, dict) else hosts)

    def traffic(self):
        return self.get("api/monitoring/traffic-statistics")

    def start_date(self):
        return self.get("api/monitoring/start_date")

    def current_devices(self):
        return self.get("api/monitoring/current-connect-devices")

    def multi_basic(self):
        return self.get("api/wlan/multi-basic-settings")

    def basic_settings(self):
        return self.get("api/wlan/basic-settings")

    def security_settings(self):
        return self.get("api/wlan/security-settings")

    def multi_security(self):
        return self.get("api/wlan/multi-security-settings")


# ---------------------------------------------------------------- mac filter

class MacFilter(object):
    """حجب/فك حجب الأجهزة عن طريق قائمة MAC في الراوتر.

    الراوتر فيه طريقتين معروفين:
      * الحديثة: api/wlan/multi-macfilter-settings (لكل شبكة/SSID قائمة وحالة)
      * القديمة: api/security/mac-filter (قائمة واحدة)
    بنجرّب الحديثة الأول، وبنحفظ الحالة الأصلية عشان منضيّعش قوائم المستخدم.
    """

    def __init__(self, client, store):
        self.c = client
        self.store = store

    def read(self):
        try:
            data = self.c.get("api/wlan/multi-macfilter-settings")
            ssids = ((data.get("Ssids") or {}).get("Ssid")) if isinstance(data, dict) else None
            ssids = as_list(ssids)
            if ssids:
                out = []
                for ssid in ssids:
                    if not isinstance(ssid, dict):
                        continue
                    macs = []
                    slots = 0
                    for key in ssid.keys():
                        m = re.match(r"^WifiMacFilterMac(\d+)$", key)
                        if m:
                            slots = max(slots, int(m.group(1)) + 1)
                            val = (ssid.get(key) or "").strip()
                            if val:
                                macs.append((val.upper(), (ssid.get("wifihostname" + m.group(1)) or "").strip()))
                    out.append({
                        "index": str(ssid.get("Index", "0")),
                        "status": num(ssid.get("WifiMacFilterStatus"), 0),
                        "macs": macs,
                        "slots": slots,
                        "raw": ssid,
                    })
                return {"kind": "multi", "ssids": out}
        except RouterError as exc:
            if exc.code not in (100002, 100003, 100005):
                raise
        try:
            data = self.c.get("api/security/mac-filter")
            policy = num(data.get("MacFilterPolicy"), 0)
            lst = data.get("MacFilterList") or {}
            macs = as_list(lst.get("MacAddress") if isinstance(lst, dict) else lst)
            return {"kind": "security", "policy": policy,
                    "macs": [(str(m).strip().upper(), "") for m in macs if str(m).strip()]}
        except RouterError as exc:
            if exc.code not in (100002, 100003, 100005):
                raise
        return {"kind": "unsupported"}

    def write(self, current, blocked_macs):
        """بيحدّث القائمة على الراوتر بإنه يضيف/يشيل MACs بتاعتنا بس."""
        blocked = sorted(set(m.upper() for m in blocked_macs))
        managed = set(str(m).upper() for m in (self.store.get("managed") or []))
        if current["kind"] == "multi":
            ssids = []
            for ssid in current["ssids"]:
                if ssid["status"] == 1:
                    raise RouterError("الراوتر مظبوط على «القائمة البيضاء» — الحجب التلقائي مش هيشتغل. "
                                      "حوّله لـ«قائمة سوداء» أو اقفله من صفحة الراوتر الأول.", code=100006)
                others = [m for m, _ in ssid["macs"] if m.upper() not in managed]
                final = others + blocked
                slots = max(ssid["slots"], len(final), 1)
                item = {"Index": ssid["index"], "WifiMacFilterStatus": 2 if blocked else 0}
                for i in range(slots):
                    if i < len(final):
                        item["WifiMacFilterMac%d" % i] = final[i]
                        item["wifihostname%d" % i] = ""
                    else:
                        item["WifiMacFilterMac%d" % i] = None
                        item["wifihostname%d" % i] = None
                ssids.append(item)
            self.c.post("api/wlan/multi-macfilter-settings", {"Ssids": {"Ssid": ssids}})
            self.store["managed"] = sorted(managed | set(blocked))
            self.store.save()
            return
        if current["kind"] == "security":
            base = num((self.store.get("baseline") or {}).get("policy"), 0)
            if current["policy"] == 2:
                raise RouterError("الراوتر مظبوط على «القائمة البيضاء» — الحجب التلقائي مش هيشتغل.", code=100006)
            keep = [m for m, _ in current["macs"] if m.upper() not in managed]
            final = keep + blocked
            self.c.post("api/security/mac-filter", {
                "MacFilterPolicy": 1 if final else base,
                "MacFilterList": {"MacAddress": final} if final else None,
            })
            self.store["managed"] = sorted(managed | set(blocked))
            self.store.save()
            return
        raise RouterError("النسخة دي من الراوتر مش بتدعم قوائم MAC من الـ API", code=100002)


# ---------------------------------------------------------------- scheduling

def parse_hhmm(text):
    m = re.match(r"^(\d{1,2}):(\d{2})$", (text or "").strip())
    if not m:
        return None
    hh, mm = int(m.group(1)), int(m.group(2))
    if hh > 23 or mm > 59:
        return None
    return hh * 60 + mm


def in_window(now, window):
    start = parse_hhmm(window.get("start"))
    end = parse_hhmm(window.get("end"))
    days = set(num(d) for d in (window.get("days") or []))
    if start is None or end is None or start == end or not days:
        return False
    mins = now.hour * 60 + now.minute
    wd = now.weekday()
    if start < end:
        return wd in days and start <= mins < end
    if wd in days and mins >= start:
        return True
    return ((wd - 1) % 7) in days and mins < end


def next_change(now, windows):
    """أقرب وقت هتتغير فيه حالة الحجب (للعرض في الصفحة)."""
    best = None
    for day in range(0, 8):
        base = (now + timedelta(days=day)).replace(hour=0, minute=0, second=0, microsecond=0)
        for window in windows:
            for key in ("start", "end"):
                mins = parse_hhmm(window.get(key))
                if mins is None:
                    continue
                when = base + timedelta(minutes=mins)
                if when > now and (best is None or when < best):
                    best = when
    return best


# ---------------------------------------------------------------- data sizes

def parse_limit(text):
    """'1024MB' / '1GB' / '0' -> بايت أو None لو مفيش حد."""
    if text is None:
        return None
    s = str(text).strip().upper().replace(" ", "")
    if not s or s in ("0", "0B", "NONE"):
        return None
    m = re.match(r"^(\d+(?:\.\d+)?)(B|KB|MB|GB|TB)?$", s)
    if not m:
        return None
    val = float(m.group(1))
    unit = m.group(2) or "B"
    mult = {"B": 1, "KB": 1024, "MB": 1024 ** 2, "GB": 1024 ** 3, "TB": 1024 ** 4}[unit]
    out = int(val * mult)
    return out if out > 0 else None


def human_size(value):
    try:
        v = float(value or 0)
    except (TypeError, ValueError):
        return "0"
    for unit in ("بايت", "كيلو", "ميجا", "جيجا", "تيرا"):
        if v < 1024 or unit == "تيرا":
            if unit == "بايت":
                return "%d بايت" % int(v)
            return ("%.1f" % v).rstrip("0").rstrip(".") + " " + unit
        v /= 1024.0
    return "%.1f تيرا" % v


# ---------------------------------------------------------------- storage

class Store(object):
    """ملف إعدادات واحد (JSON) جنب السكربت."""

    def __init__(self, path):
        self.path = path
        self.data = {
            "router": DEFAULT_ROUTER,
            "username": "admin",
            "password": "",
            "remember_password": False,
            "pin": "",
            "schedules": {},
            "manual": {},
            "baseline": None,
            "filter_kind": None,
            "managed": [],
        }
        self.lock = threading.RLock()
        self.load()

    def load(self):
        try:
            with open(self.path, "r", encoding="utf-8") as fh:
                loaded = json.load(fh)
            if isinstance(loaded, dict):
                self.data.update(loaded)
        except (IOError, OSError, ValueError):
            pass

    def save(self):
        with self.lock:
            tmp = self.path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as fh:
                json.dump(self.data, fh, ensure_ascii=False, indent=2)
            try:
                os.chmod(tmp, 0o600)
            except OSError:
                pass
            os.replace(tmp, self.path)

    def __getitem__(self, key):
        return self.data.get(key)

    def __setitem__(self, key, value):
        self.data[key] = value

    def get(self, key, default=None):
        return self.data.get(key, default)


# ---------------------------------------------------------------- panel logic

ENDPOINTS = [
    ("api/device/information", "بيانات الراوتر"),
    ("api/monitoring/status", "حالة الاتصال"),
    ("api/wlan/host-list", "قائمة الأجهزة"),
    ("api/monitoring/traffic-statistics", "عدّاد النت"),
    ("api/monitoring/start_date", "حد الباقة"),
    ("api/monitoring/current-connect-devices", "استهلاك لكل جهاز"),
    ("api/wlan/multi-basic-settings", "إعدادات الواي فاي"),
    ("api/wlan/basic-settings", "إعدادات الواي فاي (قديم)"),
    ("api/wlan/security-settings", "باسورد الواي فاي"),
    ("api/wlan/multi-security-settings", "باسورد الواي فاي (متعدد)"),
    ("api/wlan/multi-macfilter-settings", "قائمة حجب الأجهزة"),
    ("api/security/mac-filter", "قائمة حجب (قديم)"),
]


class Panel(object):
    def __init__(self, store, interval=20):
        self.store = store
        self.client = HiLink(store.get("router") or DEFAULT_ROUTER,
                             store.get("username") or "admin",
                             store.get("password") or "")
        self.filter = MacFilter(self.client, store)
        self.caps = {}
        self.caps_at = 0
        self.logs = []
        self.log_lock = threading.Lock()
        self.interval = interval
        self.stop_evt = threading.Event()
        self.sched_lock = threading.Lock()

    # -- logging ---------------------------------------------------
    def log(self, text):
        line = {"t": datetime.now().strftime("%H:%M:%S"), "m": text}
        with self.log_lock:
            self.logs.append(line)
            if len(self.logs) > 200:
                del self.logs[0]
        print("[%s] %s" % (line["t"], text))
        sys.stdout.flush()

    # -- login -----------------------------------------------------
    def login(self, password=None, remember=None):
        if password is not None:
            self.client.password = password
            self.store["password"] = password if (remember if remember is not None else self.store.get("remember_password")) else ""
        if remember is not None:
            self.store["remember_password"] = bool(remember)
            if not remember:
                self.store["password"] = ""
            elif self.client.password:
                self.store["password"] = self.client.password
        self.client.logged_in = False
        with self.client.lock:
            self.client.login()
        self.store.save()
        self.log("دخلت على الراوتر بطريقة %s" % (self.client.login_method or "?"))
        self.probe_caps(force=True)
        return {"ok": True, "method": self.client.login_method}

    def ensure_login(self):
        if self.client.logged_in:
            return True
        if not self.client.password:
            return False
        try:
            with self.client.lock:
                self.client.login()
            self.log("إعادة دخول تلقائية (%s)" % (self.client.login_method or "?"))
            self.probe_caps(force=True)
            return True
        except RouterError as exc:
            self.log("فشل إعادة الدخول: %s" % exc)
            return False

    def _relogin_retry(self, fn):
        """لو الجلسة اتقفلت (حد فتح صفحة الراوتر) بندخل تاني وبنعيد المحاولة مرة."""
        try:
            return fn()
        except RouterError as exc:
            if exc.code in (100003, 125003) and self.client.password:
                self.log("الجلسة اتقفلت — بدخل تاني")
                self.client.logged_in = False
                self.client.login()
                return fn()
            raise

    # -- capabilities ---------------------------------------------
    def probe_caps(self, force=False):
        if not force and self.caps and time.time() - self.caps_at < 300:
            return self.caps
        caps = {}
        for path, label in ENDPOINTS:
            try:
                self.client.get(path)
                caps[path] = {"label": label, "ok": True, "note": ""}
            except RouterError as exc:
                caps[path] = {"label": label, "ok": False, "note": str(exc)}
            except Exception as exc:  # noqa: BLE001
                caps[path] = {"label": label, "ok": False, "note": str(exc)}
        self.caps = caps
        self.caps_at = time.time()
        return caps

    # -- devices ---------------------------------------------------
    def blocked_set(self):
        """الـ MACs المحجوبة فعليًا على الراوتر."""
        try:
            cur = self.filter.read()
        except RouterError:
            return set()
        out = set()
        if cur["kind"] == "multi":
            for ssid in cur["ssids"]:
                if ssid["status"] == 2:
                    out.update(m for m, _ in ssid["macs"])
        elif cur["kind"] == "security":
            if cur["policy"] in (1, 2):
                out.update(m for m, _ in cur["macs"])
        return out

    def devices(self):
        hosts = self.client.host_list()
        blocked = self.blocked_set()
        schedules = self.store.get("schedules") or {}
        manual = self.store.get("manual") or {}
        out = []
        seen = set()
        for host in hosts:
            if not isinstance(host, dict):
                continue
            mac = (host.get("MacAddress") or "").strip().upper()
            if not mac:
                continue
            seen.add(mac)
            name = (host.get("HostName") or "").strip()
            sched = schedules.get(mac) or {}
            man = manual.get(mac) or {}
            out.append({
                "mac": mac,
                "name": name or "جهاز بدون اسم",
                "ip": (host.get("IpAddress") or "").strip(),
                "online": str(host.get("Active", "")).strip() == "1",
                "blocked": mac in blocked,
                "schedule": {
                    "enabled": bool(sched.get("enabled")),
                    "windows": sched.get("windows") or [],
                },
                "manual": {"until": man.get("until", 0)},
                "traffic": self._host_traffic(host),
            })
        for mac in set(list(schedules.keys()) + list(manual.keys()) + list(blocked)):
            if mac in seen:
                continue
            sched = schedules.get(mac) or {}
            out.append({
                "mac": mac,
                "name": (sched.get("name") or "جهاز مش متصل دلوقتي"),
                "ip": "",
                "online": False,
                "blocked": mac in blocked,
                "schedule": {"enabled": bool(sched.get("enabled")), "windows": sched.get("windows") or []},
                "manual": {"until": (manual.get(mac) or {}).get("until", 0)},
                "traffic": None,
            })
        out.sort(key=lambda d: (not d["online"], d["name"].lower()))
        return out

    @staticmethod
    def _host_traffic(host):
        """بعض النسخ بترجّع استهلاك لكل جهاز — لو موجود بنعرضه، لو لأ بنقول مش موجود."""
        keys = ("Traffic", "TotalTraffic", "UpTraffic", "DownTraffic", "Upload", "Download")
        found = {}
        for key in keys:
            if key in host:
                val = num(host.get(key), -1)
                if val >= 0:
                    found[key] = val
        if not found:
            return None
        down = found.get("DownTraffic", found.get("Download", 0))
        up = found.get("UpTraffic", found.get("Upload", 0))
        total = found.get("Traffic", found.get("TotalTraffic", down + up))
        return {"down": down, "up": up, "total": total}

    # -- traffic ---------------------------------------------------
    def traffic(self):
        stats = self.client.traffic()
        start = {}
        try:
            start = self.client.start_date()
        except RouterError:
            start = {}
        down = num(stats.get("CurrentMonthDownload"))
        up = num(stats.get("CurrentMonthUpload"))
        month_known = ("CurrentMonthDownload" in stats) or ("CurrentMonthUpload" in stats)
        if not month_known:
            down = num(stats.get("TotalDownload"))
            up = num(stats.get("TotalUpload"))
        used = down + up
        limit = parse_limit(start.get("DataLimit"))
        start_day = num(start.get("StartDay"), 1) or 1
        now = datetime.now()

        # دورة الشهر حسب StartDay اللي مظبوط في الراوتر
        if now.day >= start_day:
            cycle_start = now.replace(day=start_day, hour=0, minute=0, second=0, microsecond=0)
        else:
            prev = (now.replace(day=1) - timedelta(days=1))
            day = min(start_day, 28)
            cycle_start = prev.replace(day=day, hour=0, minute=0, second=0, microsecond=0)
        if cycle_start.month == 12:
            next_cycle = cycle_start.replace(year=cycle_start.year + 1, month=1)
        else:
            next_cycle = cycle_start.replace(month=cycle_start.month + 1)
        cycle_days = max(1, (next_cycle - cycle_start).days)
        elapsed = max(1, (now - cycle_start).days + 1)
        left_days = max(0, (next_cycle - now).days)
        daily = used / float(elapsed)

        out = {
            "used": used,
            "used_text": human_size(used),
            "down_text": human_size(down),
            "up_text": human_size(up),
            "limit": limit,
            "limit_text": human_size(limit) if limit else "",
            "percent": None,
            "remaining": None,
            "remaining_text": "",
            "cycle_start": cycle_start.strftime("%Y-%m-%d"),
            "next_cycle": next_cycle.strftime("%Y-%m-%d"),
            "days_left": left_days,
            "daily": int(daily),
            "daily_text": human_size(daily),
            "projected": "",
            "month_known": month_known,
            "day_used_text": human_size(num(stats.get("CurrentDayUsed"))) if "CurrentDayUsed" in stats else "",
            "per_device": self._per_device_traffic(),
        }
        if limit:
            out["remaining"] = max(0, limit - used)
            out["remaining_text"] = human_size(out["remaining"])
            out["percent"] = round(used * 100.0 / limit, 1)
            if daily > 0:
                days_to_empty = int((limit - used) / daily)
                out["projected"] = (now + timedelta(days=max(0, days_to_empty))).strftime("%Y-%m-%d")
        return out

    def _per_device_traffic(self):
        """بندوّر على أرقام استهلاك لكل جهاز. لو مش موجودة بنرجّع None (مفيش تخمين)."""
        try:
            data = self.client.current_devices()
        except RouterError:
            data = None
        rows = []
        if isinstance(data, dict):
            items = data.get("Devices") or data.get("Hosts") or {}
            items = items.get("Device") if isinstance(items, dict) else items
            for item in as_list(items):
                if isinstance(item, dict) and (item.get("MacAddress") or item.get("Traffic")):
                    rows.append(item)
        if not rows:
            return None
        out = []
        for item in rows:
            mac = (item.get("MacAddress") or "").strip().upper()
            total = num(item.get("Traffic", item.get("TotalTraffic", 0)))
            if not mac or total <= 0:
                return None
            out.append({"mac": mac, "name": (item.get("HostName") or "").strip(), "total": total})
        return out or None

    # -- blocking --------------------------------------------------
    def set_blocked(self, mac, block, minutes=0):
        mac = (mac or "").strip().upper()
        if not re.match(r"^([0-9A-F]{2}:){5}[0-9A-F]{2}$", mac):
            raise RouterError("عنوان MAC مش صحيح: %s" % mac)
        manual = dict(self.store.get("manual") or {})
        if block:
            until = int(time.time()) + minutes * 60 if minutes else 0
            manual[mac] = {"until": until, "name": self._name_of(mac)}
        else:
            manual.pop(mac, None)
            sched = dict(self.store.get("schedules") or {})
            if mac in sched:
                entry = dict(sched[mac])
                entry["enabled"] = False
                sched[mac] = entry
                self.store["schedules"] = sched
        self.store["manual"] = manual
        self.store.save()
        self.tick(force=True)
        return {"ok": True, "blocked": mac in self.blocked_set()}

    def _name_of(self, mac):
        for dev in self.devices():
            if dev["mac"] == mac:
                return dev["name"]
        return ""

    # -- schedules ------------------------------------------------
    def save_schedule(self, mac, name, enabled, windows):
        mac = (mac or "").strip().upper()
        clean = []
        for window in windows or []:
            days = sorted(set(num(d) for d in (window.get("days") or []) if 0 <= num(d) <= 6))
            start = (window.get("start") or "").strip()
            end = (window.get("end") or "").strip()
            if parse_hhmm(start) is None or parse_hhmm(end) is None or not days:
                continue
            clean.append({"days": days, "start": start, "end": end})
        sched = dict(self.store.get("schedules") or {})
        if not clean and not enabled:
            sched.pop(mac, None)
        else:
            sched[mac] = {"name": name or self._name_of(mac), "enabled": bool(enabled), "windows": clean}
        self.store["schedules"] = sched
        self.store.save()
        self.tick(force=True)
        return {"ok": True}

    def delete_schedule(self, mac):
        mac = (mac or "").strip().upper()
        sched = dict(self.store.get("schedules") or {})
        sched.pop(mac, None)
        self.store["schedules"] = sched
        self.store.save()
        self.tick(force=True)
        return {"ok": True}

    def desired_blocked(self, now=None):
        now = now or datetime.now()
        wanted = set()
        for mac, sched in (self.store.get("schedules") or {}).items():
            if not sched.get("enabled"):
                continue
            for window in sched.get("windows") or []:
                if in_window(now, window):
                    wanted.add(mac.upper())
                    break
        manual = dict(self.store.get("manual") or {})
        changed = False
        for mac, item in list(manual.items()):
            until = num(item.get("until"), 0)
            if until and until <= time.time():
                manual.pop(mac, None)
                changed = True
                continue
            wanted.add(mac.upper())
        if changed:
            self.store["manual"] = manual
            self.store.save()
        return wanted

    def tick(self, force=False):
        """المحرّك: بيقارن المطلوب بالواقع وبيطبّق الفرق على الراوتر."""
        if not self.ensure_login():
            return {"ok": False, "error": "مش مسجل دخول"}
        with self.sched_lock:
            wanted = self.desired_blocked()
            try:
                current = self._relogin_retry(self.filter.read)
            except RouterError as exc:
                return {"ok": False, "error": str(exc)}
            if current["kind"] == "unsupported":
                return {"ok": False, "error": "الراوتر مش بيدعم قوائم MAC من الـ API"}
            if self.store.get("filter_kind") != current["kind"]:
                self.store["filter_kind"] = current["kind"]
                if not self.store.get("baseline"):
                    if current["kind"] == "multi":
                        self.store["baseline"] = {"kind": "multi",
                                                  "ssids": [{"index": s["index"], "status": s["status"]} for s in current["ssids"]]}
                    else:
                        self.store["baseline"] = {"kind": "security", "policy": current["policy"]}
                self.store.save()
            actual = set()
            if current["kind"] == "multi":
                for ssid in current["ssids"]:
                    if ssid["status"] == 2:
                        actual.update(m for m, _ in ssid["macs"])
            else:
                if current["policy"] in (1, 2):
                    actual.update(m for m, _ in current["macs"])
            if actual == wanted and not force:
                return {"ok": True, "changed": False, "blocked": sorted(actual)}
            try:
                self._relogin_retry(lambda: self.filter.write(current, wanted))
            except RouterError as exc:
                self.log("فشل تطبيق الحجب: %s" % exc)
                return {"ok": False, "error": str(exc)}
            self.log("تحديث الحجب: %s" % ("، ".join(sorted(wanted)) if wanted else "مفيش أجهزة محجوبة"))
            return {"ok": True, "changed": True, "blocked": sorted(wanted)}

    # -- wifi password --------------------------------------------
    def change_wifi_password(self, new_password):
        new_password = (new_password or "").strip()
        if len(new_password) < 8:
            raise RouterError("باسورد الواي فاي لازم 8 حروف على الأقل")
        if len(new_password) > 63:
            raise RouterError("الباسورد طويل أوي (أقصى 63 حرف)")
        with self.client.lock:
            self.ensure_login()
            return self._relogin_retry(lambda: self._change_pw_inner(new_password))

    def _change_pw_inner(self, new_password):
        new_password = (new_password or "").strip()
        if len(new_password) < 8:
            raise RouterError("باسورد الواي فاي لازم 8 حروف على الأقل")
        if len(new_password) > 63:
            raise RouterError("الباسورد طويل أوي (أقصى 63 حرف)")
        with self.client.lock:
            self.ensure_login()
            errors = []
            try:
                data = self.client.multi_basic()
                ssids = as_list(((data.get("Ssids") or {}).get("Ssid")) if isinstance(data, dict) else None)
                if ssids and any("WifiWpapsk" in s for s in ssids if isinstance(s, dict)):
                    payload = []
                    for ssid in ssids:
                        item = dict(ssid)
                        item["WifiWpapsk"] = new_password
                        payload.append(item)
                    self.client.post("api/wlan/multi-basic-settings",
                                     {"Ssids": {"Ssid": payload}, "WifiRestart": 1})
                    self.log("تم تغيير باسورد الواي فاي (multi-basic-settings)")
                    return {"ok": True, "path": "api/wlan/multi-basic-settings", "restart": True}
                errors.append("multi-basic-settings مش بيرجّع الباسورد")
            except RouterError as exc:
                errors.append("multi-basic: %s" % exc)
            try:
                sec = self.client.security_settings()
                payload = {
                    "WifiAuthmode": sec.get("WifiAuthmode") or "WPA/WPA2-PSK",
                    "WifiWepKey1": sec.get("WifiWepKey1") or "",
                    "WifiWpaencryptionmodes": sec.get("WifiWpaencryptionmodes") or "MIX",
                    "WifiBasicencryptionmodes": sec.get("WifiBasicencryptionmodes") or "NONE",
                    "WifiWpapsk": new_password,
                    "WifiRestart": 1,
                }
                self.client.post("api/wlan/security-settings", payload)
                self.log("تم تغيير باسورد الواي فاي (security-settings)")
                return {"ok": True, "path": "api/wlan/security-settings", "restart": True}
            except RouterError as exc:
                errors.append("security-settings: %s" % exc)
            try:
                data = self.client.multi_security()
                ssids = as_list(((data.get("Ssids") or {}).get("Ssid")) if isinstance(data, dict) else None)
                if ssids:
                    payload = []
                    for ssid in ssids:
                        item = dict(ssid)
                        item["WifiWpapsk"] = new_password
                        payload.append(item)
                    self.client.post("api/wlan/multi-security-settings", {"Ssids": {"Ssid": payload}})
                    self.log("تم تغيير باسورد الواي فاي (multi-security-settings)")
                    return {"ok": True, "path": "api/wlan/multi-security-settings", "restart": True}
            except RouterError as exc:
                errors.append("multi-security: %s" % exc)
            raise RouterError("مقدرتش أغيّر الباسورد على النسخة دي. التفاصيل: " + " | ".join(errors))

    # -- snapshot for the UI --------------------------------------
    def snapshot(self):
        out = {
            "version": VERSION,
            "router_url": self.store.get("router"),
            "logged_in": bool(self.client.logged_in),
            "login_method": self.client.login_method,
            "has_password": bool(self.client.password),
            "remember": bool(self.store.get("remember_password")),
            "router": {},
            "traffic": None,
            "devices": [],
            "caps": self.caps,
            "logs": list(reversed(self.logs[-40:])),
            "filter_kind": self.store.get("filter_kind"),
            "now": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "errors": [],
        }
        if not self.client.logged_in:
            if self.client.password:
                if not self.ensure_login():
                    out["errors"].append(self.client.last_error or "فشل الدخول")
            return out
        try:
            self._relogin_retry(lambda: self._collect(out))
        except RouterError as exc:
            out["errors"].append(str(exc))
        if not self.caps:
            self.probe_caps()
            out["caps"] = self.caps
        return out

    def _collect(self, out):
        try:
            info = self.client.device_information()
            status = {}
            try:
                status = self.client.monitoring_status()
            except RouterError as exc:
                if exc.code in (100003, 125003):
                    raise
                status = {}
            out["router"] = {
                "name": (info.get("DeviceName") or "Huawei Router").strip(),
                "model": (info.get("DeviceName") or "").strip(),
                "version": (info.get("SoftwareVersion") or "").strip(),
                "webui": (info.get("WebUIVersion") or "").strip(),
                "network": (status.get("CurrentNetworkType") or "").strip(),
                "signal": str(status.get("SignalIcon") or status.get("SignalIconNr") or "").strip(),
                "uptime": num(status.get("CurrentConnectTime")),
            }
        except RouterError as exc:
            if exc.code in (100003, 125003):
                raise
            out["errors"].append("بيانات الراوتر: %s" % exc)
        try:
            out["traffic"] = self.traffic()
        except RouterError as exc:
            if exc.code in (100003, 125003):
                raise
            out["errors"].append("عدّاد النت: %s" % exc)
        try:
            out["devices"] = self.devices()
        except RouterError as exc:
            if exc.code in (100003, 125003):
                raise
            out["errors"].append("قائمة الأجهزة: %s" % exc)
        return out


# ---------------------------------------------------------------- the page

PAGE = r"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<meta name="theme-color" content="#0b1220">
<title>واي فاي البيت</title>
<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  :root{
    --bg:#0a101c; --card:#121c2e; --card2:#16233a; --line:#22304a;
    --txt:#e8eefc; --dim:#8fa3c4; --acc:#22d3a6; --acc2:#38bdf8;
    --warn:#f59e0b; --bad:#ef4444; --ok:#22c55e;
  }
  html,body{margin:0;padding:0;background:var(--bg);color:var(--txt);
    font-family:system-ui,-apple-system,"Segoe UI",Tahoma,"Noto Kufi Arabic",sans-serif;
    font-size:16px;line-height:1.5}
  body{padding:14px 12px 40px;max-width:620px;margin:0 auto}
  h1,h2,h3{margin:0;font-weight:700}
  .top{display:flex;align-items:center;gap:10px;margin:2px 0 16px}
  .logo{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;
    background:linear-gradient(135deg,#22d3a6,#38bdf8);color:#04121c;font-size:20px}
  .top .t{flex:1;min-width:0}
  .top h1{font-size:19px}
  .top .sub{color:var(--dim);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dot{width:9px;height:9px;border-radius:50%;background:var(--bad);display:inline-block;margin-inline-end:6px;vertical-align:middle}
  .dot.on{background:var(--ok);box-shadow:0 0 0 4px rgba(34,197,94,.15)}
  .card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px}
  .card h2{font-size:15px;margin-bottom:10px;display:flex;align-items:center;gap:8px}
  .card h2 .i{opacity:.75;display:inline-flex}
  .card h2 .i svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.9;
    stroke-linecap:round;stroke-linejoin:round}
  .muted{color:var(--dim);font-size:12.5px}
  .row{display:flex;gap:8px;align-items:center}
  .row>*{min-width:0}
  .btn{border:0;border-radius:12px;padding:11px 14px;font:inherit;font-weight:600;font-size:14px;
    background:var(--card2);color:var(--txt);cursor:pointer;transition:.15s;white-space:nowrap}
  .btn:active{transform:scale(.97)}
  .btn.pri{background:linear-gradient(135deg,#22d3a6,#38bdf8);color:#04121c}
  .btn.danger{background:rgba(239,68,68,.15);color:#ff9d9d;border:1px solid rgba(239,68,68,.35)}
  .btn.ok{background:rgba(34,211,166,.15);color:#7cf0cf;border:1px solid rgba(34,211,166,.35)}
  .btn.ghost{background:transparent;border:1px solid var(--line);color:var(--dim)}
  .btn.wide{width:100%;justify-content:center}
  input[type=text],input[type=password],input[type=time]{
    width:100%;background:#0c1524;border:1px solid var(--line);border-radius:11px;
    padding:11px 12px;color:var(--txt);font:inherit;font-size:15px;outline:none}
  input:focus{border-color:var(--acc2)}
  label.f{display:block;font-size:12.5px;color:var(--dim);margin:10px 0 5px}
  /* traffic */
  .big{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
  .big b{font-size:34px;letter-spacing:-.5px;line-height:1.1}
  .big span{color:var(--dim);font-size:13px}
  .bar{height:11px;border-radius:99px;background:#0c1524;overflow:hidden;margin:12px 0 6px;border:1px solid var(--line)}
  .bar>i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#22d3a6,#38bdf8);
    transition:width .5s ease;width:0}
  .bar.warn>i{background:linear-gradient(90deg,#f59e0b,#fbbf24)}
  .bar.bad>i{background:linear-gradient(90deg,#ef4444,#f97316)}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
  .kv{background:#0c1524;border:1px solid var(--line);border-radius:12px;padding:9px 11px}
  .kv .k{font-size:11.5px;color:var(--dim)}
  .kv .v{font-size:15px;font-weight:600;margin-top:2px}
  /* devices */
  .dev{background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:11px 12px;margin-bottom:9px}
  .dev.blocked{border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.07)}
  .dev .h{display:flex;align-items:center;gap:9px}
  .dev .nm{font-weight:700;font-size:14.5px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pill{font-size:11px;padding:2px 8px;border-radius:99px;border:1px solid var(--line);color:var(--dim)}
  .pill.on{color:#7cf0cf;border-color:rgba(34,211,166,.35);background:rgba(34,211,166,.1)}
  .pill.off{color:#ffb4b4;border-color:rgba(239,68,68,.35);background:rgba(239,68,68,.1)}
  .dev .meta{font-size:11.5px;color:var(--dim);margin-top:3px;direction:ltr;text-align:right}
  .dev .acts{display:flex;gap:7px;margin-top:9px}
  .dev .acts .btn{flex:1;padding:9px;font-size:13px;text-align:center}
  .sw{position:relative;width:50px;height:29px;border-radius:99px;background:#31415f;
    border:1px solid #41547a;cursor:pointer;transition:.2s;flex:none}
  .sw::after{content:"";position:absolute;top:2px;right:2px;width:23px;height:23px;border-radius:50%;
    background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.45);transition:.2s}
  .sw.on{background:var(--bad);border-color:#f87171}
  .sw.on::after{right:23px}
  /* sheet */
  .sheet{position:fixed;inset:0;background:rgba(4,8,15,.72);display:none;align-items:flex-end;z-index:50;backdrop-filter:blur(3px)}
  .sheet.open{display:flex}
  .sheet .inner{background:var(--card);width:100%;max-width:620px;margin:0 auto;border-radius:20px 20px 0 0;
    padding:16px 14px 22px;max-height:88vh;overflow:auto;border:1px solid var(--line)}
  .sheet h3{font-size:16px;margin-bottom:4px}
  .days{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .day{padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:#0c1524;color:var(--dim);
    font-size:12.5px;cursor:pointer}
  .day.on{background:rgba(56,189,248,.15);border-color:rgba(56,189,248,.5);color:#bfe9ff}
  .times{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .win{background:#0c1524;border:1px solid var(--line);border-radius:12px;padding:10px;margin-bottom:8px}
  .win .x{float:left;color:var(--bad);cursor:pointer;font-size:18px;line-height:1}
  .toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%) translateY(80px);background:#16233a;
    border:1px solid var(--line);color:var(--txt);padding:11px 16px;border-radius:12px;font-size:13.5px;
    box-shadow:0 10px 30px rgba(0,0,0,.4);transition:.25s;z-index:99;max-width:90vw;text-align:center}
  .toast.show{transform:translateX(-50%) translateY(0)}
  .toast.bad{border-color:rgba(239,68,68,.5)}
  .err{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);color:#ffc9c9;
    padding:9px 11px;border-radius:11px;font-size:12.5px;margin-bottom:8px}
  details summary{cursor:pointer;color:var(--dim);font-size:13px;padding:4px 0}
  table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
  th,td{text-align:right;padding:6px 4px;border-bottom:1px solid var(--line);vertical-align:top}
  th{color:var(--dim);font-weight:500}
  .ok-i{color:var(--ok)} .bad-i{color:var(--bad)}
  .logbox{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--dim);
    max-height:150px;overflow:auto;direction:ltr;text-align:left;background:#0c1524;border-radius:10px;padding:8px}
  .hide{display:none!important}
</style>
</head>
<body>

<div class="top">
  <div class="logo"><svg viewBox="0 0 24 24" style="width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round"><path d="M4 9.5a12 12 0 0116 0"/><path d="M7 13a8 8 0 0110 0"/><path d="M10 16.5a3.5 3.5 0 014 0"/><circle cx="12" cy="20" r=".6" fill="currentColor"/></svg></div>
  <div class="t">
    <h1>واي فاي البيت</h1>
    <div class="sub" id="sub"><span class="dot" id="dot"></span><span id="subtxt">بجرب أوصل للراوتر…</span></div>
  </div>
  <button class="btn ghost" onclick="load(true)" id="ref">تحديث</button>
</div>

<div id="errors"></div>

<!-- دخول -->
<div class="card" id="loginCard">
  <h2><span class="i"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V7.5a4 4 0 018 0V10"/><circle cx="12" cy="15" r="1.2"/></svg></span> الدخول للراوتر</h2>
  <div class="muted" id="loginHint">اكتب باسورد الراوتر — نفس اللي بتدخل بيه على 192.168.8.1. غالبًا admin</div>
  <label class="f">باسورد الراوتر</label>
  <input type="password" id="routerPw" placeholder="••••••••" autocomplete="current-password">
  <label class="row muted" style="margin-top:10px;gap:7px">
    <input type="checkbox" id="remember" style="width:18px;height:18px">
    احفظ الباسورد على الجهاز ده (ملف محمي)
  </label>
  <button class="btn pri wide" style="margin-top:12px" onclick="doLogin()" id="loginBtn">دخول</button>
</div>

<!-- النت -->
<div class="card hide" id="trafficCard">
  <h2><span class="i"><svg viewBox="0 0 24 24"><path d="M3.5 9.5a13 13 0 0117 0"/><path d="M6.5 13a8.5 8.5 0 0111 0"/><path d="M9.6 16.4a4 4 0 014.8 0"/><circle cx="12" cy="19.5" r="1"/></svg></span> النت</h2>
  <div class="big"><b id="tUsed">—</b><span id="tUsedLbl">مستخدم الشهر ده</span></div>
  <div class="bar" id="tBar"><i id="tBarFill"></i></div>
  <div class="row" style="justify-content:space-between">
    <span class="muted" id="tPct">—</span>
    <span class="muted" id="tLimit">—</span>
  </div>
  <div class="grid">
    <div class="kv"><div class="k">فاضل</div><div class="v" id="tRemain">—</div></div>
    <div class="kv"><div class="k">أيام فاضلة في الشهر</div><div class="v" id="tDays">—</div></div>
    <div class="kv"><div class="k">متوسط الاستهلاك اليومي</div><div class="v" id="tDaily">—</div></div>
    <div class="kv"><div class="k">متوقع يخلص</div><div class="v" id="tProj">—</div></div>
  </div>
  <div class="muted" id="tSplit" style="margin-top:9px"></div>
</div>

<!-- مين بيستهلك -->
<div class="card hide" id="perDevCard">
  <h2><span class="i"><svg viewBox="0 0 24 24"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg></span> استهلاك الأجهزة</h2>
  <div id="perDevBody"></div>
</div>

<!-- الأجهزة -->
<div class="card hide" id="devCard">
  <h2><span class="i"><svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/></svg></span> الأجهزة المتصلة <span class="muted" id="devCount"></span></h2>
  <div id="devList"></div>
</div>

<!-- الباسورد -->
<div class="card hide" id="pwCard">
  <h2><span class="i"><svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4"/><path d="M11 11l9 9"/><path d="M17 17l2-2"/></svg></span> باسورد الواي فاي</h2>
  <div class="muted" id="ssidLine"></div>
  <label class="f">الباسورد الجديد</label>
  <div class="row">
    <input type="password" id="newPw" placeholder="8 حروف على الأقل" autocomplete="new-password">
    <button class="btn ghost" onclick="togglePw()" id="eye">👁</button>
  </div>
  <div class="muted" style="margin-top:7px">لو غيّرته، كل الأجهزة هتحتاج تدخل الباسورد الجديد.</div>
  <button class="btn pri wide" style="margin-top:11px" onclick="changePw()" id="pwBtn">غيّر الباسورد</button>
</div>

<!-- التشخيص -->
<div class="card hide" id="diagCard">
  <details>
    <summary>التشخيص — إيه اللي شغال على الراوتر ده وإيه لأ</summary>
    <div id="capsBody"></div>
    <div class="muted" style="margin-top:10px">آخر تحديثات:</div>
    <div class="logbox" id="logBox"></div>
  </details>
</div>

<!-- نافذة المواعيد -->
<div class="sheet" id="sheet">
  <div class="inner">
    <h3 id="shTitle">مواعيد الجهاز</h3>
    <div class="muted" id="shSub"></div>
    <label class="f">الأيام</label>
    <div class="days" id="shDays"></div>
    <label class="f">فترات الحجب (من — لـ)</label>
    <div id="shWins"></div>
    <button class="btn ghost wide" onclick="addWin()" style="margin-bottom:10px">+ ضيف فترة</button>
    <div class="row" style="gap:8px">
      <button class="btn pri" style="flex:1" onclick="saveSched()">حفظ</button>
      <button class="btn danger" onclick="delSched()">مسح</button>
      <button class="btn ghost" onclick="closeSheet()">إلغاء</button>
    </div>
  </div>
</div>

<div style="text-align:center;margin:16px 0 0">
  <a href="/help" style="color:#8fa3c4;font-size:12.5px;text-decoration:none;border:1px solid #22304a;
     padding:8px 14px;border-radius:11px;display:inline-block">الدليل — إزاي أشغّلها وإيه اللي شغال</a>
</div>

<div class="toast" id="toast"></div>

<script>
__JS__
</script>
</body>
</html>
"""


HELP = r"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>دليل التشغيل</title>
<style>
  html,body{max-width:100%;overflow-x:hidden}
  body{margin:0 auto;padding:16px 14px 50px;background:#0a101c;color:#e8eefc;max-width:620px;
    font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;line-height:1.7;font-size:15px}
  .step>div:last-child{min-width:0;flex:1}
  h1{font-size:20px;margin:0 0 4px}
  h2{font-size:15.5px;margin:22px 0 8px;color:#7cf0cf}
  .sub{color:#8fa3c4;font-size:12.5px;margin-bottom:16px}
  .card{background:#121c2e;border:1px solid #22304a;border-radius:14px;padding:13px;margin-bottom:10px}
  .step{display:flex;gap:10px;align-items:flex-start;margin-bottom:12px}
  .n{flex:none;width:26px;height:26px;border-radius:9px;background:linear-gradient(135deg,#22d3a6,#38bdf8);
    color:#04121c;font-weight:800;display:grid;place-items:center;font-size:14px}
  code,pre{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;direction:ltr;text-align:left}
  pre{background:#0c1524;border:1px solid #22304a;border-radius:11px;padding:11px;margin:8px 0;
    white-space:pre-wrap;word-break:break-all;max-width:100%}
  code{word-break:break-all}
  table{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}
  td,th{word-break:break-word}
  th,td{text-align:right;padding:8px 5px;border-bottom:1px solid #22304a;vertical-align:top}
  th{color:#8fa3c4;font-weight:500;font-size:12px}
  .ok{color:#7cf0cf} .warn{color:#fbbf24} .bad{color:#ff9d9d}
  a{color:#7cc7ff}
  .note{background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.25);border-radius:12px;
    padding:11px;font-size:13px;color:#cfe6ff}
  .warnbox{background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.3);border-radius:12px;
    padding:11px;font-size:13px;color:#ffe3b0}
  .back{display:inline-block;margin-top:18px;color:#8fa3c4;font-size:13px;text-decoration:none;
    border:1px solid #22304a;padding:9px 14px;border-radius:11px}
</style>
</head>
<body>
<h1>دليل التشغيل</h1>
<div class="sub">لوحة تحكم الواي فاي — بتشتغل على الموبايل نفسه بـ Termux</div>

<div class="card">
  <h2 style="margin-top:0">٣ خطوات</h2>
  <div class="step"><div class="n">١</div><div>
    نزّل تطبيق <b>Termux</b> من F-Droid:
    <a href="https://f-droid.org/packages/com.termux/" target="_blank" rel="noreferrer">f-droid.org/packages/com.termux</a>
    <div class="sub" style="margin:4px 0 0">النسخة اللي في Google Play قديمة ومش بتنزل بايثون صح — خُد اللي من F-Droid.</div>
  </div></div>
  <div class="step"><div class="n">٢</div><div>
    نزّل ملف <b>wifi.py</b> من الشات (هيروح في مجلد التنزيلات)، وافتح Termux والصق الأمر ده:
    <pre id="cmd">pkg install python -y &amp;&amp; termux-setup-storage &amp;&amp; cp ~/storage/downloads/wifi.py ~ &amp;&amp; cd ~ &amp;&amp; python wifi.py</pre>
    <div class="sub" style="margin:0">هيسألك Termux صلاحية الملفات — اضغط <b>Allow</b>. أول مرة بياخد دقيقة أو اتنين.</div>
  </div></div>
  <div class="step"><div class="n">٣</div><div>
    افتح المتصفح على: <code>http://127.0.0.1:8080</code>
    <div class="sub" style="margin:4px 0 0">الصفحة بتفتح على الموبايل نفسه — مفيش IP ولا شبكة خارجية.</div>
  </div></div>
</div>

<div class="card">
  <h2 style="margin-top:0">لو قال «No such file»</h2>
  الملف نزل في مكان تاني. الصق ده بدل الأمر اللي فوق، وهو بيدوّر عليه لوحده:
  <pre>F=$(find ~/storage/shared -name "wifi.py" 2>/dev/null | head -1); echo "لقيت: $F"; cp "$F" ~/wifi.py &amp;&amp; cd ~ &amp;&amp; python wifi.py</pre>
  لو لسه مش لاقيه: افتح تطبيق الملفات، انقل wifi.py لمجلد <b>Download</b>، وجرب تاني.
</div>

<div class="card">
  <h2 style="margin-top:0">إيه اللي شغال على B636 وإيه لأ</h2>
  <table>
    <tr><th>الحاجة</th><th>الحالة</th><th>ملاحظة</th></tr>
    <tr><td>قائمة الأجهزة (اسم · IP · MAC · متصل)</td><td class="ok">مضمون</td>
        <td>من <code>api/wlan/host-list</code> — موجود على كل نسخ HiLink</td></tr>
    <tr><td>حجب / فك جهاز</td><td class="warn">بيعتمد على النسخة</td>
        <td>بيشتغل بقائمة MAC في الراوتر. اللوحة بتكتشفها لوحدها، ولو مش موجودة بتقولك في «التشخيص»</td></tr>
    <tr><td>مواعيد لكل جهاز</td><td class="warn">من اللوحة مش من الراوتر</td>
        <td>الراوتر مفيهوش جدولة لكل جهاز؛ اللوحة هي اللي بتحجب وتفك في المواعيد. لازم تفضل شغالة</td></tr>
    <tr><td>تغيير باسورد الواي فاي</td><td class="warn">بيعتمد على النسخة</td>
        <td>بيجرب ٣ مسارات لحد ما واحدة تنجح، والراوتر بيعيد تشغيل الواي فاي بعدها</td></tr>
    <tr><td>عدّاد النت الشهري + فاضل كام</td><td class="ok">غالبًا شغال</td>
        <td>من <code>traffic-statistics</code> و<code>start_date</code>. لو مفيش حد مظبوط في الراوتر بيقولك كده</td></tr>
    <tr><td>استهلاك لكل جهاز</td><td class="bad">غالبًا مش موجود</td>
        <td>معظم نسخ HiLink مش بترجّع أرقام لكل جهاز. اللوحة بتجرّب، ولو مفيش بتقول «مفيش» — ومبتحطش أرقام من عندها</td></tr>
    <tr><td>مين بيستهلك النت (تطبيقات)</td><td class="bad">مستحيل من الراوتر</td>
        <td>الراوتر بيشوف بايتات بس. ده محتاج تطبيق على الجهاز نفسه</td></tr>
  </table>
</div>

<div class="warnbox">
  <b>لازم تعرف:</b> اللوحة بتشتغل طول ما Termux مفتوح. لو قفلت التطبيق أو الموبايل قفل،
  الصفحة بتقف والمواعيد مش هتتنفّذ. لو عايزها تفضل شغالة، خلي Termux في الخلفية ومن غير تحسين بطارية.
</div>

<div class="card">
  <h2 style="margin-top:0">البديل الرسمي (الأسهل لناس كتير)</h2>
  هواوي عندها تطبيق رسمي للراوتر ده اسمه <b>HUAWEI AI Life</b>. بيعرض الأجهزة، ويوقف جهاز،
  ويوريك استهلاك النت، وبتغيّر منه باسورد الواي فاي — من غير أي إعداد ولا Termux.
  <div class="sub" style="margin-top:8px">
    اللوحة دي بتزيد عليه: المواعيد التلقائية لكل جهاز، وعدّاد الباقة بالتفصيل، وكل حاجة في صفحة واحدة عربية.
  </div>
</div>

<div class="card">
  <h2 style="margin-top:0">مشاكل شائعة</h2>
  <table>
    <tr><td><b>«باسورد غلط»</b></td><td>الباسورد اللي بتدخل بيه على 192.168.8.1 مش باسورد الواي فاي. لو منسيه، اضغط دوسة طويلة على زرار Reset في الراوتر.</td></tr>
    <tr><td><b>«الجلسة اتقفلت»</b></td><td>حد فتح صفحة الراوتر في تاب تاني. اللوحة بتدخل تاني لوحدها، ولو فضلت، دوس «تحديث».</td></tr>
    <tr><td><b>«مش قادر أوصل للراوتر»</b></td><td>الموبايل مش على واي فاي الراوتر، أو الراوتر على 192.168.8.1 مش 192.168.1.1. جرّب <code>--router http://192.168.1.1</code>.</td></tr>
    <tr><td><b>«مفيش حد للباقة»</b></td><td>مفيش حد بيانات مظبوط في الراوتر. ظبطه من صفحة الراوتر (Settings ← Data limit) وهيظهر هنا.</td></tr>
  </table>
</div>

<a class="back" href="/">← رجوع للوحة</a>
</body>
</html>
"""


JS = r"""
var S = null, sheetMac = null, sheetDays = [], sheetWins = [], sheetName = "";
var AR_D = ["الاتنين","التلات","الأربع","الخميس","الجمعة","السبت","الحد"];
var nf = new Intl.NumberFormat("ar-EG", {maximumFractionDigits:1});

function $(id){ return document.getElementById(id); }
function esc(t){ return String(t==null?"":t).replace(/[&<>"']/g, function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }

function toast(msg, bad){
  var t = $("toast"); t.textContent = msg; t.className = "toast show" + (bad?" bad":"");
  clearTimeout(t._h); t._h = setTimeout(function(){ t.className = "toast"; }, 3200);
}

function api(path, body){
  var opt = {method: body===undefined ? "GET" : "POST", headers:{}};
  if (body !== undefined){ opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  return fetch(path, opt).then(function(r){
    return r.json().catch(function(){ return {ok:false, error:"رد غير مفهوم من السيرفر"}; })
      .then(function(j){
        if (r.status === 401 && j.need_pin){ askPin(); throw new Error("محتاج رمز الدخول"); }
        if (!r.ok || j.ok === false) throw new Error(j.error || ("خطأ " + r.status));
        return j;
      });
  });
}

function askPin(){
  if (document.getElementById("pinOverlay")) return;
  var d = document.createElement("div");
  d.id = "pinOverlay";
  d.style.cssText = "position:fixed;inset:0;background:#0a101c;z-index:200;display:flex;" +
    "flex-direction:column;justify-content:center;padding:26px;gap:12px";
  d.innerHTML = '<div style="font-size:20px;font-weight:700;text-align:center">رمز الدخول</div>' +
    '<div style="color:#8fa3c4;font-size:13px;text-align:center;line-height:1.6">' +
    'الرمز مطبوع في الشاشة السودة على الكمبيوتر<br>وموجود في ملف wifi_panel_config.json</div>' +
    '<input id="pinIn" type="tel" inputmode="numeric" maxlength="8" placeholder="••••"' +
    ' style="width:100%;background:#0c1524;border:1px solid #22304a;border-radius:12px;padding:14px;' +
    'color:#e8eefc;font-size:22px;text-align:center;letter-spacing:8px;outline:none">' +
    '<button id="pinGo" style="border:0;border-radius:12px;padding:13px;font:inherit;font-weight:700;' +
    'background:linear-gradient(135deg,#22d3a6,#38bdf8);color:#04121c">دخول</button>';
  document.body.appendChild(d);
  var go = function(){
    var pin = document.getElementById("pinIn").value.trim();
    if (!pin) return;
    fetch("/api/pin", {method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({pin: pin})}).then(function(r){ return r.json(); }).then(function(j){
      if (j.ok){ location.reload(); }
      else { document.getElementById("pinIn").value = ""; toast(j.error || "الرمز غلط", true); }
    }).catch(function(){ toast("مش قادر أوصل للسيرفر", true); });
  };
  document.getElementById("pinGo").onclick = go;
  document.getElementById("pinIn").addEventListener("keydown", function(e){ if (e.key === "Enter") go(); });
  setTimeout(function(){ var el = document.getElementById("pinIn"); if (el) el.focus(); }, 100);
}

function load(force){
  if (force) $("ref").textContent = "…";
  api("/api/state").then(function(st){ S = st; render(); }).catch(function(e){
    toast(e.message, true);
    $("subtxt").textContent = "السيرفر مش رادّ";
  }).then(function(){ $("ref").textContent = "تحديث"; });
}

function netName(v){
  var m = {"0":"", "2":"GPRS", "3":"EDGE", "4":"3G", "9":"HSPA+", "14":"3G", "17":"HSPA+",
           "19":"4G LTE", "20":"4G LTE", "41":"5G", "101":"5G"};
  var k = String(v||"").trim();
  return m[k] !== undefined ? m[k] : (k ? "شبكة " + k : "");
}

function render(){
  var r = S.router || {};
  $("dot").className = "dot" + (S.logged_in ? " on" : "");
  $("subtxt").textContent = S.logged_in
    ? (r.name || "الراوتر") + (netName(r.network) ? " · " + netName(r.network) : "") +
      (r.signal ? " · إشارة " + r.signal : "")
    : (S.has_password ? "مش قادر أدخل — اتأكد من الباسورد" : "محتاج باسورد الراوتر");

  $("errors").innerHTML = (S.errors || []).map(function(e){
    return '<div class="err">' + esc(e) + '</div>'; }).join("");

  $("loginCard").className = "card" + (S.logged_in ? " hide" : "");
  if (!S.logged_in){ $("remember").checked = !!S.remember; }

  ["trafficCard","perDevCard","devCard","pwCard","diagCard"].forEach(function(id){
    $(id).className = "card" + (S.logged_in ? "" : " hide");
  });

  if (S.logged_in){
    renderTraffic(S.traffic);
    renderPerDev(S.traffic);
    renderDevices(S.devices || []);
    $("ssidLine").textContent = (r.name ? r.name + " · " : "") + (r.model ? r.model : "") +
      (r.version ? " · إصدار " + r.version : "");
    renderCaps(S.caps || {});
    $("logBox").innerHTML = (S.logs || []).map(function(l){
      return esc(l.t) + "  " + esc(l.m); }).join("<br>");
  }
}

function renderTraffic(t){
  if (!t){ $("trafficCard").className = "card hide"; return; }
  $("trafficCard").className = "card";
  $("tUsed").textContent = nf.format(parseFloat(t.used_text.replace(/[^\d.]/g,"")) || 0) + " " + t.used_text.replace(/^[\d.,]+\s*/,"");
  $("tUsedLbl").textContent = t.month_known ? "مستخدم الشهر ده (تحميل + رفع)" : "إجمالي مستخدم (الراوتر مش بيفرّق الشهر)";
  $("tSplit").textContent = "تحميل " + t.down_text + " · رفع " + t.up_text +
    (t.day_used_text ? " · النهاردة " + t.day_used_text : "");
  var fill = $("tBarFill"), bar = $("tBar");
  if (t.limit && t.percent !== null){
    var p = Math.max(0, Math.min(100, t.percent));
    fill.style.width = p + "%";
    bar.className = "bar" + (p >= 90 ? " bad" : (p >= 70 ? " warn" : ""));
    $("tPct").textContent = nf.format(t.percent) + "% من الباقة";
    $("tLimit").textContent = "الباقة " + t.limit_text;
    $("tRemain").textContent = t.remaining_text;
  } else {
    fill.style.width = "100%";
    bar.className = "bar";
    $("tPct").textContent = "مفيش حد للباقة مظبّط في الراوتر";
    $("tLimit").textContent = "";
    $("tRemain").textContent = "—";
  }
  $("tDays").textContent = nf.format(t.days_left) + " يوم";
  $("tDaily").textContent = t.daily_text;
  $("tProj").textContent = t.projected ? t.projected : (t.limit ? "مش بيخلص بالاستهلاك الحالي" : "—");
}

function renderPerDev(t){
  var list = t && t.per_device;
  if (!list || !list.length){ $("perDevCard").className = "card hide"; return; }
  $("perDevCard").className = "card";
  var max = Math.max.apply(null, list.map(function(d){ return d.total; })) || 1;
  $("perDevBody").innerHTML = list.map(function(d){
    var pct = Math.round(d.total * 100 / max);
    return '<div style="margin-bottom:8px"><div class="row" style="justify-content:space-between">' +
      '<span style="font-size:13px">' + esc(d.name || d.mac) + '</span>' +
      '<span class="muted">' + esc(human(d.total)) + '</span></div>' +
      '<div class="bar" style="margin:5px 0 0"><i style="width:' + pct + '%"></i></div></div>';
  }).join("");
}

function human(b){
  var u = ["بايت","كيلو","ميجا","جيجا","تيرا"], i = 0, v = b || 0;
  while (v >= 1024 && i < u.length-1){ v /= 1024; i++; }
  return (i ? nf.format(Math.round(v*10)/10) : nf.format(v)) + " " + u[i];
}

function renderDevices(list){
  $("devCount").textContent = "(" + nf.format(list.length) + ")";
  if (!list.length){
    $("devList").innerHTML = '<div class="muted">مفيش أجهزة ظاهرة دلوقتي.</div>'; return;
  }
  $("devList").innerHTML = list.map(function(d){
    var schedOn = d.schedule && d.schedule.enabled && (d.schedule.windows || []).length;
    return '<div class="dev' + (d.blocked ? " blocked" : "") + '">' +
      '<div class="h">' +
        '<span class="nm">' + esc(d.name) + '</span>' +
        '<span class="pill ' + (d.online ? "on" : "off") + '">' + (d.online ? "متصل" : "مش متصل") + '</span>' +
        '<button class="sw' + (d.blocked ? " on" : "") + '" onclick="toggleBlock(\'' + d.mac + '\',' + (d.blocked?"false":"true") + ')" title="حجب/فك"></button>' +
      '</div>' +
      '<div class="meta">' + esc(d.ip || "—") + ' · ' + esc(d.mac) + '</div>' +
      '<div class="acts">' +
        '<button class="btn ' + (schedOn ? "ok" : "ghost") + '" onclick="openSheet(\'' + d.mac + '\')">' +
          (schedOn ? "مواعيد مظبوطة ✓" : "ظبط مواعيد") + '</button>' +
        '<button class="btn ghost" onclick="blockFor(\'' + d.mac + '\',30)">حجب ٣٠ دقيقة</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

function renderCaps(caps){
  var keys = Object.keys(caps);
  if (!keys.length){ $("capsBody").innerHTML = '<div class="muted">لسه.</div>'; return; }
  $("capsBody").innerHTML = '<table><tr><th>الأمر</th><th>الحالة</th></tr>' + keys.map(function(k){
    var c = caps[k];
    return '<tr><td style="direction:ltr;text-align:left;font-size:11px">' + esc(k) + '</td><td>' +
      (c.ok ? '<span class="ok-i">شغال</span>' : '<span class="bad-i">' + esc(c.note || "مش شغال") + '</span>') +
      '</td></tr>';
  }).join("") + '</table>';
}

function doLogin(){
  var pw = $("routerPw").value;
  if (!pw){ toast("اكتب الباسورد الأول", true); return; }
  $("loginBtn").textContent = "بيدخل…";
  api("/api/login", {password: pw, remember: $("remember").checked}).then(function(){
    $("routerPw").value = ""; toast("دخلت ✓"); load();
  }).catch(function(e){ toast(e.message, true); }).then(function(){ $("loginBtn").textContent = "دخول"; });
}

function toggleBlock(mac, on){
  api("/api/device/block", {mac: mac, block: on}).then(function(j){
    toast(on ? "اتحجب ✓" : "اتفك الحجب ✓"); load();
  }).catch(function(e){ toast(e.message, true); });
}

function blockFor(mac, mins){
  api("/api/device/block", {mac: mac, block: true, minutes: mins}).then(function(){
    toast("محجوب لمدة " + mins + " دقيقة"); load();
  }).catch(function(e){ toast(e.message, true); });
}

function togglePw(){
  var f = $("newPw");
  f.type = f.type === "password" ? "text" : "password";
}

function changePw(){
  var pw = $("newPw").value;
  if (pw.length < 8){ toast("الباسورد لازم 8 حروف على الأقل", true); return; }
  if (!confirm("متأكد إنك تغيّر باسورد الواي فاي؟ الأجهزة هتحتاج تدخل الباسورد الجديد.")) return;
  $("pwBtn").textContent = "بيغيّر…";
  api("/api/wifi/password", {password: pw}).then(function(){
    $("newPw").value = ""; toast("اتغيّر ✓ استنى الراوتر يرستَرت الواي فاي");
  }).catch(function(e){ toast(e.message, true); }).then(function(){ $("pwBtn").textContent = "غيّر الباسورد"; });
}

function openSheet(mac){
  sheetMac = mac;
  var d = (S.devices || []).filter(function(x){ return x.mac === mac; })[0] || {name:"", schedule:{}};
  sheetName = d.name || "";
  sheetWins = (d.schedule && d.schedule.windows ? d.schedule.windows : []).map(function(w){
    return {days: (w.days || []).slice(), start: w.start, end: w.end}; });
  if (!sheetWins.length) sheetWins = [{days:[], start:"22:00", end:"06:00"}];
  sheetDays = [];
  sheetWins.forEach(function(w){ w.days.forEach(function(dd){ if (sheetDays.indexOf(dd) < 0) sheetDays.push(dd); }); });
  $("shTitle").textContent = "مواعيد: " + sheetName;
  $("shSub").textContent = "في الفترات دي الجهاز بيتحجب عن الواي فاي تلقائيًا.";
  $("sheet").className = "sheet open";
  drawSheet();
}

function drawSheet(){
  $("shDays").innerHTML = AR_D.map(function(name, i){
    return '<div class="day' + (sheetDays.indexOf(i) >= 0 ? " on" : "") + '" onclick="pickDay(' + i + ')">' + name + '</div>';
  }).join("");
  $("shWins").innerHTML = sheetWins.map(function(w, i){
    return '<div class="win"><span class="x" onclick="delWin(' + i + ')">×</span>' +
      '<div class="times">' +
        '<div><div class="muted" style="margin-bottom:5px">من</div>' +
        '<input type="time" value="' + esc(w.start) + '" onchange="setWin(' + i + ',\'start\',this.value)"></div>' +
        '<div><div class="muted" style="margin-bottom:5px">لـ</div>' +
        '<input type="time" value="' + esc(w.end) + '" onchange="setWin(' + i + ',\'end\',this.value)"></div>' +
      '</div></div>';
  }).join("");
}

function pickDay(i){
  var k = sheetDays.indexOf(i);
  if (k >= 0) sheetDays.splice(k,1); else sheetDays.push(i);
  sheetWins.forEach(function(w){ w.days = sheetDays.slice(); });
  drawSheet();
}
function setWin(i, key, val){ sheetWins[i][key] = val; }
function addWin(){ sheetWins.push({days: sheetDays.slice(), start:"00:00", end:"06:00"}); drawSheet(); }
function delWin(i){ sheetWins.splice(i,1); if (!sheetWins.length) addWin(); else drawSheet(); }
function closeSheet(){ $("sheet").className = "sheet"; }

function saveSched(){
  if (!sheetDays.length){ toast("اختار يوم واحد على الأقل", true); return; }
  var wins = sheetWins.map(function(w){ return {days: sheetDays.slice(), start: w.start, end: w.end}; });
  api("/api/schedules", {mac: sheetMac, name: sheetName, enabled: true, windows: wins}).then(function(){
    closeSheet(); toast("اتحفظ ✓"); load();
  }).catch(function(e){ toast(e.message, true); });
}

function delSched(){
  api("/api/schedules/delete", {mac: sheetMac}).then(function(){
    closeSheet(); toast("اتمسح ✓"); load();
  }).catch(function(e){ toast(e.message, true); });
}

load();
setInterval(function(){ load(); }, 30000);
"""


# ---------------------------------------------------------------- engine

class Engine(threading.Thread):
    """بيطبّق المواعيد كل شوية (كل interval ثانية)."""

    def __init__(self, panel):
        threading.Thread.__init__(self)
        self.daemon = True
        self.panel = panel

    def run(self):
        while not self.panel.stop_evt.wait(self.panel.interval):
            try:
                self.panel.tick()
            except Exception as exc:  # noqa: BLE001
                self.panel.log("خطأ في المحرّك: %s" % exc)


# ---------------------------------------------------------------- web server

class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    panel = None
    store = None
    attempts = {}

    def log_message(self, fmt, *args):
        return

    # -- helpers ---------------------------------------------------
    def _send(self, code, body, ctype="application/json; charset=utf-8", extra=None):
        raw = body.encode("utf-8") if isinstance(body, str) else body
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        for key, val in (extra or {}).items():
            self.send_header(key, val)
        self.end_headers()
        try:
            self.wfile.write(raw)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def json(self, obj, code=200):
        self._send(code, json.dumps(obj, ensure_ascii=False), "application/json; charset=utf-8")

    def body(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 65536:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else {}
        except (ValueError, UnicodeDecodeError):
            return {}

    def token_for(self, pin):
        return hmac.new(pin.encode("utf-8"), b"wifi-panel", hashlib.sha256).hexdigest()[:32]

    def authed(self):
        pin = self.store.get("pin") or ""
        if not pin:
            return True
        cookie = self.headers.get("Cookie") or ""
        for part in cookie.split(";"):
            if "=" not in part:
                continue
            key, val = part.strip().split("=", 1)
            if key == "wp_auth" and hmac.compare_digest(val.strip(), self.token_for(pin)):
                return True
        return False

    def client_ip(self):
        return self.client_address[0] if self.client_address else "?"

    # -- routes ----------------------------------------------------
    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        if path in ("/", "/index.html"):
            html = PAGE.replace("__JS__", JS)
            return self._send(200, html, "text/html; charset=utf-8")
        if path == "/help":
            return self._send(200, HELP, "text/html; charset=utf-8")
        if path == "/favicon.ico":
            return self._send(204, b"", "image/x-icon")
        if path.startswith("/api/"):
            if not self.authed():
                return self.json({"ok": False, "error": "PIN", "need_pin": True}, 401)
            if path == "/api/state":
                try:
                    return self.json(self.panel.snapshot())
                except RouterError as exc:
                    return self.json({"ok": False, "error": str(exc)}, 502)
            if path == "/api/ping":
                return self.json({"ok": True, "version": VERSION})
        return self.json({"ok": False, "error": "مش موجود"}, 404)

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path
        data = self.body()
        if path == "/api/pin":
            return self.check_pin(data)
        if not self.authed():
            return self.json({"ok": False, "error": "PIN", "need_pin": True}, 401)
        try:
            if path == "/api/login":
                res = self.panel.login(data.get("password"), bool(data.get("remember")))
                self.panel.tick(force=True)
                return self.json(res)
            if path == "/api/logout":
                self.panel.client.logout()
                return self.json({"ok": True})
            if path == "/api/device/block":
                return self.json(self.panel.set_blocked(
                    data.get("mac"), bool(data.get("block")), num(data.get("minutes"), 0)))
            if path == "/api/schedules":
                return self.json(self.panel.save_schedule(
                    data.get("mac"), data.get("name"), bool(data.get("enabled")), data.get("windows")))
            if path == "/api/schedules/delete":
                return self.json(self.panel.delete_schedule(data.get("mac")))
            if path == "/api/wifi/password":
                return self.json(self.panel.change_wifi_password(data.get("password")))
            if path == "/api/settings":
                if data.get("router"):
                    self.store["router"] = str(data["router"]).strip().rstrip("/")
                    self.panel.client.base = self.store["router"]
                if data.get("username"):
                    self.store["username"] = str(data["username"]).strip()
                    self.panel.client.username = self.store["username"]
                self.store.save()
                return self.json({"ok": True})
        except RouterError as exc:
            return self.json({"ok": False, "error": str(exc)}, 400)
        except Exception as exc:  # noqa: BLE001
            self.panel.log("خطأ: %s" % exc)
            return self.json({"ok": False, "error": "خطأ داخلي: %s" % exc}, 500)
        return self.json({"ok": False, "error": "مش موجود"}, 404)

    def check_pin(self, data):
        pin = self.store.get("pin") or ""
        ip = self.client_ip()
        tries, until = Handler.attempts.get(ip, (0, 0))
        if until and time.time() < until:
            return self.json({"ok": False, "error": "استنى دقيقة وجرب تاني"}, 429)
        if not pin or hmac.compare_digest(str(data.get("pin") or ""), pin):
            Handler.attempts.pop(ip, None)
            cookie = "wp_auth=%s; Path=/; Max-Age=2592000; SameSite=Lax; HttpOnly" % self.token_for(pin)
            self.send_response(200)
            raw = json.dumps({"ok": True}).encode("utf-8")
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Set-Cookie", cookie)
            self.end_headers()
            self.wfile.write(raw)
            return
        tries += 1
        if tries >= 5:
            Handler.attempts[ip] = (0, time.time() + 60)
            return self.json({"ok": False, "error": "محاولات كتير — استنى دقيقة"}, 429)
        Handler.attempts[ip] = (tries, 0)
        return self.json({"ok": False, "error": "الرمز غلط"}, 401)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


# ---------------------------------------------------------------- main

def lan_ip():
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.settimeout(0.4)
        sock.connect(("192.168.8.1", 80))
        ip = sock.getsockname()[0]
        sock.close()
        return ip
    except OSError:
        try:
            return socket.gethostbyname(socket.gethostname())
        except OSError:
            return "127.0.0.1"


def main(argv=None):
    ap = argparse.ArgumentParser(description="لوحة تحكم الواي فاي — Huawei HiLink")
    ap.add_argument("--port", type=int, default=8080, help="بورت الصفحة (افتراضي 8080)")
    ap.add_argument("--bind", default="127.0.0.1", help="العنوان اللي الصفحة بتسمع عليه (افتراضي: الموبايل نفسه بس)")
    ap.add_argument("--router", default=None, help="عنوان الراوتر (افتراضي http://192.168.8.1)")
    ap.add_argument("--user", default=None, help="اسم مستخدم الراوتر (افتراضي admin)")
    ap.add_argument("--password", default=None, help="باسورد الراوتر — لو مش عايز تكتبه كل مرة")
    ap.add_argument("--remember", action="store_true", help="احفظ الباسورد في ملف الإعدادات")
    ap.add_argument("--config", default=None, help="مسار ملف الإعدادات")
    ap.add_argument("--interval", type=int, default=20, help="كل كام ثانية يتأكد من المواعيد")
    ap.add_argument("--pin", action="store_true", help="اطلب رمز دخول حتى لو الصفحة على الموبايل بس")
    ap.add_argument("--no-pin", action="store_true", help="من غير رمز دخول خالص")
    ap.add_argument("--new-pin", action="store_true", help="اعمل رمز دخول جديد")
    ap.add_argument("--open", action="store_true", help="افتح الصفحة في المتصفح أول ما تشتغل")
    args = ap.parse_args(argv)

    here = os.path.dirname(os.path.abspath(__file__))
    cfg_path = args.config or os.path.join(here, "wifi_panel_config.json")
    store = Store(cfg_path)

    if args.router:
        store["router"] = args.router.strip().rstrip("/")
    if args.user:
        store["username"] = args.user.strip()
    if args.password is not None:
        store["password"] = args.password if args.remember else args.password
        store["remember_password"] = bool(args.remember)
    if not store.get("router"):
        store["router"] = DEFAULT_ROUTER

    loopback = args.bind in ("127.0.0.1", "localhost", "::1")
    want_pin = bool(args.pin) or (not loopback)
    if args.no_pin:
        want_pin = False
    if want_pin:
        if args.new_pin or not store.get("pin"):
            store["pin"] = "%04d" % secrets.randbelow(10000)
    else:
        store["pin"] = ""
    store.save()

    panel = Panel(store, interval=max(5, args.interval))
    Handler.panel = panel
    Handler.store = store

    if store.get("password"):
        try:
            panel.login()
        except RouterError as exc:
            panel.log("الدخول التلقائي فشل: %s" % exc)

    engine = Engine(panel)
    engine.start()

    local_url = "http://127.0.0.1:%d" % args.port
    print("")
    print("  لوحة تحكم الواي فاي — شغالة ✓")
    print("  ────────────────────────────────────────────")
    print("  افتح في المتصفح : %s" % local_url)
    if not loopback:
        print("  من جهاز تاني    : http://%s:%d  (نفس شبكة الواي فاي)" % (lan_ip(), args.port))
    if store.get("pin"):
        print("  رمز الدخول      : %s" % store.get("pin"))
    print("  الراوتر         : %s" % store.get("router"))
    print("  الإعدادات في    : %s" % cfg_path)
    print("  ────────────────────────────────────────────")
    print("  سيب الشاشة دي مفتوحة. لو قفلت التطبيق الصفحة بتقف.")
    print("  اقفل بـ Ctrl+C")
    print("")
    if args.open or os.environ.get("TERMUX_VERSION"):
        def _open():
            time.sleep(1.2)
            for cmd in (["am", "start", "-a", "android.intent.action.VIEW", "-d", local_url],
                        ["termux-open-url", local_url]):
                try:
                    subprocess.call(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    return
                except Exception:
                    continue
        threading.Thread(target=_open, daemon=True).start()

    httpd = Server((args.bind, args.port), Handler)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  باي 👋")
    finally:
        panel.stop_evt.set()
        try:
            panel.client.logout()
        except Exception:
            pass
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())

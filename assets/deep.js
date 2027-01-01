/* صفحات العناصر — طبقة الفهم */
(function () {
  var wrap = document.querySelector('.wrap');
  if (!wrap) return;
  var h1 = document.querySelector('.hero h1');
  if (!h1) return;

  /* ---------- قراءة بيانات الصفحة ---------- */
  var name = (h1.textContent || '').trim();
  if (!name) return;

  var spec = {}, specEl = document.querySelector('.spec');
  if (specEl) {
    var k = specEl.children;
    for (var i = 0; i + 1 < k.length; i += 2) {
      var kk = (k[i].textContent || '').trim(), vv = (k[i + 1].textContent || '').trim();
      if (kk) spec[kk] = vv;
    }
  }
  var crumbEl = document.querySelector('.crumb');
  var section = spec['القسم'] || '', world = spec['العالم'] || '';
  if (!section && crumbEl) {
    var cp = (crumbEl.textContent || '').split('←');
    if (cp.length > 1) section = cp[1].trim();
  }
  if (!section) return; /* صفحة مش صفحة عنصر */

  var descEl = document.querySelector('.card p');
  var desc = descEl ? (descEl.textContent || '').trim() : '';
  var langs = (spec['لغة في ويكيبيديا'] || '').replace(/[^\d]/g, '');
  var year = spec['سنة الظهور'] || spec['سنة التصنيع'] || '';
  var maker = spec['المُصنِّع'] || spec['المصنع'] || spec['الصانع'] || '';
  var origin = spec['بلد المنشأ'] || spec['البلد'] || '';
  var peers = [];
  var sug = document.querySelector('.sug');
  if (sug) {
    var as = sug.querySelectorAll('a');
    for (var j = 0; j < as.length && peers.length < 4; j++) {
      var t = (as[j].textContent || '').trim();
      if (t) peers.push(t);
    }
  }
  var hasImg = !!document.querySelector('.hero img');

  /* ---------- فهم الوصف ---------- */
  var type = '', place = '', fact = '', factVal = '';
  var m = desc.match(/^«(.+?)»\s*(.*)$/);
  if (m) { fact = m[1].trim(); factVal = m[2].trim(); desc = ''; }
  var m2 = desc.match(/^(.+?)\s+في\s+(.+)$/);
  if (m2) { type = m2[1].trim(); place = m2[2].trim(); }
  else if (desc) type = desc;

  function norm(s) {
    return (s || '').replace(/[\u064B-\u0652]/g, '').replace(/^ال/, '').replace(/\s+/g, '');
  }
  function same(a, b) {
    a = norm(a); b = norm(b);
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.length >= 3 && b.indexOf(a) > -1) return true;
    if (b.length >= 3 && a.indexOf(b) > -1) return true;
    return a.slice(0, 3) === b.slice(0, 3) && a.length > 2 && b.length > 2;
  }
  var latinDesc = /^[\x00-\x7F]+$/.test(desc);
  var fit = type && section ? same(type, section) : null;

  /* ---------- أدوات بناء ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function card(title) {
    var c = el('div', 'card');
    var h = el('h2', 'sf-h', title);
    h.style.cssText = 'font-size:18px;margin:0 0 10px';
    c.appendChild(h);
    return c;
  }
  var out = [];

  /* ---------- ١) اسأل نفسك ---------- */
  var qa = [];

  var a1;
  if (type) {
    a1 = 'الوصف اللي جاي معه في الصفحة' + (latinDesc ? ' (مكتوب بالإنجليزي)' : '') + ': «' + type + '»، والقسم «' + section + '» جوه عالم «' + world + '». التصنيف ده جاي من بيانات الموسوعة نفسها — الصفحة مش بتشرح ليه اتحط هنا.';
  } else if (fact) {
    a1 = 'الصفحة مش فيها وصف للعنصر، بس فيها «' + fact + '»: ' + factVal + '. ومحطوط في قسم «' + section + '» جوه عالم «' + world + '». الوصف اللي يفسّر التصنيف مش موجود.';
  } else {
    a1 = 'الصفحة مش فيها وصف للعنصر، ومحطوط في قسم «' + section + '» جوه عالم «' + world + '». الوصف اللي يفسّر التصنيف مش موجود.';
  }
  qa.push(['ليه «' + name + '» محسوب في قسم «' + section + '»؟', a1]);

  var a2 = '';
  if (latinDesc && type) {
    a2 = 'الوصف في الصفحة مكتوب بالإنجليزي («' + type + '») والقسم مكتوب بالعربي («' + section + '»). الصفحة مش بترجم ولا بتربط الاتنين — فده أول حاجة ناقصة فيها.';
  } else if (type && fit === false) {
    a2 = 'وصفه «' + desc + '» وقسمه «' + section + '» مش نفس الحاجة. يعني التصنيف مش دقيق زي الوصف، والاتنين مش هيوصفوك بنفس الصورة. ده أول حاجة تشك فيها في الصفحة.';
  } else if (type && fit === true) {
    a2 = 'مفيش تعارض: «' + desc + '» و«' + section + '» نفس العيلة.' + (year ? ' الاستثناء اللي بيفرقه عن اللي جنبه: سنة ' + year + '.' : '');
  } else if (year) {
    a2 = 'الصفحة بتحدد سنة ' + year + '، وده اللي يفرقه عن عناصر تانية في نفس القسم. اللي مش موجود: إيه اللي حصل قبله وبعده.';
  } else if (origin) {
    a2 = 'منسوب لـ«' + origin + '»، وده اللي يفرقه عن عناصر القسم اللي مش منسوبة لمكان.';
  } else if (maker) {
    a2 = 'المُصنِّع «' + maker + '»، وده اللي يفرقه. باقي القسم مش مضمون إنه من نفس المصنع.';
  }
  if (a2) qa.push(['إيه الاستثناء؟', a2]);

  var ev = [];
  if (hasImg) ev.push('صورة');
  if (langs) ev.push('ذكر في ' + langs + ' نسخة لغوية من ويكيبيديا');
  if (year) ev.push('سنة: ' + year);
  if (origin) ev.push('بلد المنشأ: ' + origin);
  if (maker) ev.push('المُصنِّع: ' + maker);
  if (peers.length) ev.push(peers.length + ' عناصر قريبة في نفس القسم');
  var strength = '';
  if (langs) {
    var L = parseInt(langs, 10);
    strength = L >= 20 ? 'توثيقه واسع في ويكيبيديا.' : (L >= 5 ? 'توثيقه متوسط في ويكيبيديا.' : 'توثيقه ضعيف في ويكيبيديا — لغة واحدة أو لغتين.');
  }
  qa.push(['إيه اللي يثبت الكلام ده؟',
    'اللي في الصفحة: ' + (ev.length ? ev.join(' · ') : 'اسم وقسم بس') + '. ' + strength +
    ' اللي مش فيها: نص مصدر أو مرجع أو تفاصيل. فالثقة على قد اللي فوق بالظبط.']);

  var c1 = card('اسأل نفسك');
  qa.forEach(function (p, idx) {
    var box = el('div', 'sf-q');
    var q = el('p', 'sf-qt', (idx + 1) + '. ' + p[0]);
    var btn = el('button', 'sf-btn', 'شوف الإجابة');
    btn.type = 'button';
    var ans = el('div', 'sf-a', p[1]);
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var open = ans.classList.toggle('on');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'اخفي الإجابة' : 'شوف الإجابة';
    });
    box.appendChild(q); box.appendChild(btn); box.appendChild(ans);
    c1.appendChild(box);
  });
  out.push(c1);

  /* ---------- ٢) أربع نقاط ---------- */
  var p1 = desc ? desc : (fact ? 'مش متاح — الصفحة مش فيها وصف، بس فيها «' + fact + '»: ' + factVal + '.' : 'مش متاح — الصفحة مش فيها وصف للعنصر.');
  var p2 = [];
  if (place) p2.push('منسوب لمكان: ' + place);
  if (origin) p2.push('بلد المنشأ: ' + origin);
  if (maker) p2.push('المُصنِّع: ' + maker);
  if (year) p2.push('سنة: ' + year);
  if (!p2.length && fact && factVal) p2.push('«' + fact + '»: ' + factVal);
  var p2t = p2.length ? p2.join(' · ') : 'مش متاح — الصفحة مش بتقول أصله ولا ليه موجود.';
  var p3 = 'مش متاح — الصفحة مش بتقول وظيفته ولا أهميته.';
  var p4;
  if (peers.length) {
    var diff = type ? 'هو «' + type + '»؛ الصفحة مش بتقول نوعهم.' : 'الصفحة مش بتقول الفرق.';
    if (year) diff = 'سنة ' + year + '؛ الصفحة مش بتقول سنينهم.';
    p4 = 'قريب منه في نفس القسم: ' + peers.slice(0, 3).join('، ') + '. الفرق اللي في البيانات: ' + diff;
  } else {
    p4 = 'مش متاح — مفيش عناصر قريبة في الصفحة.';
  }
  var c2 = card('أربع نقاط');
  [['إيه هو', p1], ['أصله / ليه موجود', p2t], ['دوره', p3], ['اللي يشبهه ويفرق عنه', p4]].forEach(function (row) {
    var d = el('div', 'sf-row');
    d.appendChild(el('div', 'sf-k', row[0]));
    d.appendChild(el('div', 'sf-v', row[1]));
    c2.appendChild(d);
  });
  out.push(c2);

  /* ---------- ٣) احكيها في ٥ دقايق ---------- */
  var c3 = card('احكيها في ٥ دقايق');
  c3.appendChild(el('p', 'sf-line', 'اشرح «' + name + '» لحد ميعرفهوش، من غير ما تقرا.'));
  var t = el('div', 'sf-timer', '5:00');
  var bStart = el('button', 'sf-btn sf-go', 'ابدأ');
  var bReset = el('button', 'sf-btn sf-ghost', 'تصفير');
  bStart.type = 'button'; bReset.type = 'button';
  var endAt = 0, left = 300, tick = null;
  function show() {
    var s = Math.max(0, Math.ceil(left));
    t.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    t.classList.toggle('done', s === 0);
  }
  function run() {
    clearInterval(tick);
    tick = setInterval(function () {
      left = (endAt - Date.now()) / 1000;
      show();
      if (left <= 0) {
        clearInterval(tick);
        bStart.textContent = 'خلص الوقت';
        t.textContent = '0:00';
        t.classList.add('done');
      }
    }, 250);
  }
  bStart.addEventListener('click', function () {
    if (tick) { clearInterval(tick); tick = null; bStart.textContent = 'كمّل'; return; }
    if (left <= 0) left = 300;
    endAt = Date.now() + left * 1000;
    bStart.textContent = 'وقفة';
    run();
  });
  bReset.addEventListener('click', function () {
    clearInterval(tick); tick = null; left = 300; show(); bStart.textContent = 'ابدأ';
    t.classList.remove('done');
  });
  show();
  var bar = el('div', 'sf-bar');
  bar.appendChild(t); bar.appendChild(bStart); bar.appendChild(bReset);
  c3.appendChild(bar);
  out.push(c3);

  /* ---------- ٤) سؤال مفتوح ---------- */
  var slug = (location.pathname.split('/')[2] || '');
  var openMap = {
    weapons: 'إيه اللي يخلي سلاح ينتشر أكتر من غيره؟',
    food: 'إيه اللي يخلي أكلة تعيش أكتر من غيرها؟',
    earth: 'إيه اللي يخلي حاجة زي دي تتغيّر أو تختفي مع الوقت؟'
  };
  var oq = openMap[slug] || ('إيه اللي ناقص في الصفحة دي عشان تعرف «' + name + '» فعلًا؟');
  var c4 = card('سؤال مفتوح');
  c4.appendChild(el('p', 'sf-line', oq));
  c4.appendChild(el('p', 'sf-hint', 'جاوب في دماغك قبل ما تقفل الصفحة. لو معرفتش تجاوب، يبقى لسه ما فهمتهاش.'));
  out.push(c4);

  /* ---------- ستايل + تركيب ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.sf-q{margin:0 0 14px}',
    '.sf-qt{margin:0 0 8px;font-weight:700;line-height:1.6}',
    '.sf-btn{font:inherit;font-size:14px;border:1px solid #123A2E;background:#123A2E;color:#F6F1E4;border-radius:999px;padding:6px 14px;cursor:pointer}',
    '.sf-btn.sf-ghost{background:transparent;color:#123A2E}',
    '.sf-a{display:none;margin-top:8px;padding:10px 12px;border-radius:12px;background:#f2ecdc;color:#123A2E;line-height:1.8}',
    '.sf-a.on{display:block}',
    '.sf-row{display:grid;grid-template-columns:1fr;gap:2px;padding:10px 0;border-top:1px solid #ddd5c2}',
    '.sf-row:first-of-type{border-top:0;padding-top:0}',
    '.sf-k{font-size:13px;color:#6b6a5e}',
    '.sf-v{font-size:15px;line-height:1.8}',
    '.sf-line{margin:0 0 10px;line-height:1.8}',
    '.sf-hint{margin:0;font-size:13px;color:#6b6a5e;line-height:1.8}',
    '.sf-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
    '.sf-timer{font-variant-numeric:tabular-nums;font-size:26px;font-weight:700;min-width:84px;text-align:center;letter-spacing:.5px}',
    '.sf-timer.done{color:#8a2b1e}',
    '@media(min-width:640px){.sf-row{grid-template-columns:150px 1fr;gap:14px;align-items:start}}'
  ].join('');
  document.head.appendChild(css);

  var last = null;
  var cards = wrap.querySelectorAll('.card');
  if (cards.length) last = cards[cards.length - 1];
  out.forEach(function (n) {
    if (last && last.parentNode) last.parentNode.insertBefore(n, last.nextSibling);
    else wrap.appendChild(n);
    last = n;
  });
})();

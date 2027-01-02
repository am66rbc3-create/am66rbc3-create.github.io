/* WORLD ATLAS engine ÃÂ¢ÃÂÃÂ rebuilt on the zoo visual base */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LNAME = {ar:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂÃÂÃÂ©',en:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¥ÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂÃÂÃÂ²ÃÂÃÂÃÂÃÂ©',fr:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©',de:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',ru:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©',es:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¥ÃÂÃÂ³ÃÂÃÂ¨ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',tr:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂ©',fa:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂ±ÃÂÃÂ³ÃÂÃÂÃÂÃÂ©',la:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂªÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ©',it:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¥ÃÂÃÂÃÂÃÂ·ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',pt:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂ±ÃÂÃÂªÃÂÃÂºÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',nl:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',pl:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',uk:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',sv:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',id:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¥ÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©',ms:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ²ÃÂÃÂÃÂÃÂ©',ur:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂ±ÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',hi:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',bn:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂÃÂÃÂºÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',zh:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂµÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ©',ja:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂ¨ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',ko:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂ©',vi:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂªÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',th:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',he:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ¨ÃÂÃÂ±ÃÂÃÂÃÂÃÂ©',el:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',ro:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',hu:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂºÃÂÃÂ§ÃÂÃÂ±ÃÂÃÂÃÂÃÂ©',cs:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂ´ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ©',da:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂ©',fi:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ©',no:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ©',sr:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂµÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂÃÂÃÂ©',bg:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂÃÂÃÂºÃÂÃÂ§ÃÂÃÂ±ÃÂÃÂÃÂÃÂ©',hr:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂ§ÃÂÃÂªÃÂÃÂÃÂÃÂ©',sk:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',ca:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂªÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ©',az:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂ°ÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂÃÂÃÂ¬ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',kk:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂ²ÃÂÃÂ§ÃÂÃÂ®ÃÂÃÂÃÂÃÂ©',uz:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂ²ÃÂÃÂ¨ÃÂÃÂÃÂÃÂÃÂÃÂ©',sw:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ§ÃÂÃÂ­ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ©',am:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂ©',ha:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂ§',af:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',sq:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂ¨ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ©',hy:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂ±ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ©',ka:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ±ÃÂÃÂ¬ÃÂÃÂÃÂÃÂ©',eu:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂ§ÃÂÃÂ³ÃÂÃÂÃÂÃÂÃÂÃÂ©',gl:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¬ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©',eo:'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¥ÃÂÃÂ³ÃÂÃÂ¨ÃÂÃÂ±ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂ'};
const LTR = new Set(['en','fr','de','ru','es','tr','fa','la','it','pt','nl','pl','uk','sv','id','ms','ur','hi','bn','zh','ja','ko','vi','th','he','el','ro','hu','cs','da','fi','no','sr','bg','hr','sk','ca','az','kk','uz','sw','am','ha','af','sq','hy','ka','eu','gl','eo']);
const arNum = (n) => (n == null ? '' : Number(n).toLocaleString('ar-EG'));

const WORLD = document.body.dataset.world || null;
let D = null, ALL = [], IDX = {}, SEC = {}, CAT = {}, GIDX = null;
const VIEWMODE = {};
function setView(k, m) { VIEWMODE[k] = m; render(); }
function openZoom(img, nm, pos) {
  let lb = document.getElementById('lb');
  if (!lb) {
    lb = document.createElement('div'); lb.id = 'lb'; lb.className = 'lb';
    lb.innerHTML = '<button class="x" aria-label="ÃÂÃÂ¥ÃÂÃÂºÃÂÃÂÃÂÃÂ§ÃÂÃÂ">ÃÂÃÂ</button><img alt=""><div class="cap"></div>';
    document.body.appendChild(lb);
    lb.querySelector('.x').onclick = () => lb.classList.remove('on');
    lb.onclick = e => { if (e.target === lb) lb.classList.remove('on'); };
    const im = lb.querySelector('img'); let sc = 1, tx = 0, ty = 0, pts = new Map(), d0 = 0, base = 1;
    const ap = () => { im.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + sc + ')'; };
    im.addEventListener('pointerdown', e => { im.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.hypot(a.x - b.x, a.y - b.y); base = sc; } });
    im.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), px = p.x, py = p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; sc = Math.max(1, Math.min(5, base * Math.hypot(a.x - b.x, a.y - b.y) / (d0 || 1))); ap(); return; }
      if (sc > 1) { tx += p.x - px; ty += p.y - py; ap(); } });
    im.addEventListener('pointerup', e => { pts.delete(e.pointerId); if (sc <= 1.02) { sc = 1; tx = ty = 0; ap(); } });
    im.addEventListener('wheel', e => { e.preventDefault(); sc = Math.max(1, Math.min(5, sc - e.deltaY / 400)); ap(); }, { passive: false });
  }
  const im = lb.querySelector('img');
  im.src = img; im.alt = nm || ''; im.style.transform = 'none';
  lb.querySelector('.cap').textContent = nm || '';
  lb.classList.add('on');
}
document.addEventListener('click', e => {
  const z = e.target.closest && e.target.closest('.zi');
  if (z) { e.preventDefault(); e.stopPropagation(); openZoom(z.dataset.img, z.dataset.nm); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const lb = document.getElementById('lb'); if (lb) lb.classList.remove('on'); } });

function imgUrl(u, w) {
  if (!u) return '';
  if (u.startsWith('/img')) return u;
  w = w || 800;
  if (u.includes('Special:FilePath/')) return u + (u.includes('?') ? '&' : '?') + 'width=' + w;
  /* thumb.wikimedia.org only serves pre-generated sizes (120/500/ÃÂ¢ÃÂÃÂ¦) ÃÂ¢ÃÂÃÂ do not rewrite */
  return u;
}

const SHOWN = {};
function isSens(it) { return !!(it && (it.sensitive || it.spec)); }
function sensLabel(it){ if(it&&it.spec&&!it.sensitive) return it.spec_note||'ÃÂÃÂ¹ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ© ÃÂÃÂÃÂÃÂ­ÃÂÃÂÃÂÃÂÃÂÃÂ¸ÃÂÃÂ©'; return (it && it.sens) || 'ÃÂÃÂµÃÂÃÂÃÂÃÂ±ÃÂÃÂ© ÃÂÃÂ­ÃÂÃÂ³ÃÂÃÂ§ÃÂÃÂ³ÃÂÃÂ©'; }
function revealBtn(it) { return '<span class="sn">' + esc(sensLabel(it)) + '</span>' + '<button class="reveal" type="button" onclick="var w=this.parentNode;w.classList.toggle(\'shown\');this.textContent=w.classList.contains(\'shown\')?\'ÃÂÃÂ¥ÃÂÃÂ®ÃÂÃÂÃÂÃÂ§ÃÂÃÂ¡ ÃÂÃÂ§ÃÂÃÂÃÂÃÂµÃÂÃÂÃÂÃÂ±ÃÂÃÂ©\':\'ÃÂÃÂ¥ÃÂÃÂ¸ÃÂÃÂÃÂÃÂ§ÃÂÃÂ± ÃÂÃÂ§ÃÂÃÂÃÂÃÂµÃÂÃÂÃÂÃÂ±ÃÂÃÂ©\'">ÃÂÃÂ¥ÃÂÃÂ¸ÃÂÃÂÃÂÃÂ§ÃÂÃÂ± ÃÂÃÂ§ÃÂÃÂÃÂÃÂµÃÂÃÂÃÂÃÂ±ÃÂÃÂ©</button>'; }
function wrapImg(html, it) { return isSens(it) ? '<span class="blurwrap">' + html + revealBtn(it) + '</span>' : html; }

function norm(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}
const stem = (s) => norm(s).replace(/^\u0627\u0644/, '');

function crumbs(items) {
  return '<div class="crumb">' + items.map((x, i) =>
    (x.u ? '<a href="' + esc(x.u) + '">' + esc(x.t) + '</a>' : '<span>' + esc(x.t) + '</span>')
  ).join(' ÃÂ¢ÃÂÃÂº ') + '</div>';
}

/* ---------- slideshow ---------- */
let PL = { list: [], i: 0, t: null };
function slideshow(list, start) {
  if (!list.length) return;
  PL.list = list; PL.i = start || 0;
  let ov = $('#play');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'play'; ov.className = 'play';
    ov.innerHTML = '<div class="bar"><i></i></div><button class="x" aria-label="ÃÂÃÂ¥ÃÂÃÂºÃÂÃÂÃÂÃÂ§ÃÂÃÂ">ÃÂÃÂ</button>' +
      '<div class="stg"></div><div class="nav"><div data-d="-1">ÃÂ¢ÃÂÃÂº</div><div data-d="1">ÃÂ¢ÃÂÃÂ¹</div></div>' +
      '<div class="cap"><b></b><span></span><i class="ct"></i></div>';
    document.body.appendChild(ov);
    ov.querySelector('.x').onclick = () => stopPlay();
    $$('.nav div', ov).forEach(d => d.onclick = () => step(+d.dataset.d));
    document.addEventListener('keydown', e => {
      if (!ov.classList.contains('on')) return;
      if (e.key === 'Escape') stopPlay();
      if (e.key === 'ArrowRight') step(-1);
      if (e.key === 'ArrowLeft') step(1);
    });
    let sx = null;
    ov.addEventListener('pointerdown', e => { sx = e.clientX; });
    ov.addEventListener('pointerup', e => {
      if (sx === null) return; const d = e.clientX - sx; sx = null;
      if (Math.abs(d) > 40) { step(d > 0 ? -1 : 1); restart(); }
    });
  }
  ov.classList.add('on');
  showSlide(); restart();
}
function restart() { clearInterval(PL.t); PL.t = setInterval(() => step(1), 3000); }
function stopPlay() { clearInterval(PL.t); const ov = $('#play'); if (ov) ov.classList.remove('on'); }
function step(d) { PL.i = (PL.i + d + PL.list.length) % PL.list.length; showSlide(); }
function showSlide() {
  const ov = $('#play'); if (!ov) return;
  const it = PL.list[PL.i], stg = $('.stg', ov);
  const im = document.createElement('img');
  im.className = 'm' + (PL.i % 5) + (isSens(it) ? ' blurred' : '');
  im.referrerPolicy = 'no-referrer';
  im.src = imgUrl(it.img, 1200); im.alt = it.ar || it.en || '';
  stg.innerHTML = '';
  if (isSens(it)) {
    const w = document.createElement('span'); w.className = 'blurwrap';
    w.innerHTML = revealBtn(it); w.insertBefore(im, w.firstChild); stg.appendChild(w);
  } else stg.appendChild(im);
  $('.cap b', ov).textContent = it.ar || it.en || '';
  $('.cap span', ov).textContent = it.en || '';
  $('.cap .ct', ov).textContent = arNum(PL.i + 1) + ' / ' + arNum(PL.list.length);
}

/* ---------- cards ---------- */
function card(it) {
  const imgs = (it.imgs && it.imgs.length ? it.imgs : (it.img ? [it.img] : [])).slice(0, 4);
  const n = imgs.length;
  const ini = '<span class="ini">' + esc(((it.ar || it.en || '?').trim().charAt(0)) || '?') + '</span>';
  const fb = esc(imgUrl(imgs[0], 320));
  const loc = esc(it.loc || imgUrl(imgs[0], 320));
  const mos = ini + (n ? '<img class="fill' + (isSens(it) ? ' blurred' : '') + '" style="object-position:' + esc(it.pos || '50% 50%') + '" width="500" height="250" src="' + loc + '" data-fb="' + (it.loc ? '' : fb) + '" alt="' + esc(it.ar || it.en || '') +
      '" loading="lazy" decoding="async" onerror="if(!this.dataset.e){this.dataset.e=1;this.src=this.dataset.fb}else{this.style.display=\'none\'}">' : '');
  const cnt = n > 1 ? '<em class="cnt">' + arNum(n) + '</em>' : '';
  const num = it.num ? '<b class="cnum">' + esc(it.num.v) + '<i class="ck">' + esc(it.num.k) + '</i></b>' : '';
  const line = it.line ? '<span class="cline">' + esc(it.line) + '</span>' : '';
  const zi = imgs[0] ? '<i class="zi" role="button" tabindex="0" data-img="' + esc(imgs[0]) + '" data-nm="' + esc(it.ar || it.en || '') + '" data-pos="' + esc(it.pos || '50% 50%') + '" title="ÃÂÃÂªÃÂÃÂÃÂÃÂ¨ÃÂÃÂÃÂÃÂ±">ÃÂ¢ÃÂ¤ÃÂ¢</i>' : '';
  return '<a class="fsq' + (it.sec === 'weapons' ? ' wpn' : '') + '" href="#/i/' + esc(it.id) + '"><span class="th">' + mos + cnt + zi +
    '<span class="ovl"><span class="ctxt"><b class="cttl">' + esc(it.ar || it.en || '') + '</b>' + line + '</span>' + num + '</span></span></a>';
}
function grid(list) {
  const key = location.hash || '#/';
  const n = SHOWN[key] || 60;
  const part = list.slice(0, n);
  const rest = list.length - part.length;
  const btn = rest > 0 ? '<button class="morebtn" onclick="SHOWN[\'' + key + '\']=' + (n + 60) + ';render()">ÃÂÃÂ´ÃÂÃÂÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ²ÃÂÃÂÃÂÃÂ¯ (' + rest + ')</button>' : '';
  const vm = VIEWMODE[key] || (new URLSearchParams(location.search).get('vm') || 'grid');
  const bar = '<div class="vbar"><button class="vb' + (vm === 'grid' ? ' on' : '') + '" onclick="setView(\'' + key + '\',\'grid\')">ÃÂÃÂ´ÃÂÃÂ¨ÃÂÃÂÃÂÃÂ©</button>' +
    '<button class="vb' + (vm === 'story' ? ' on' : '') + '" onclick="setView(\'' + key + '\',\'story\')">ÃÂÃÂ³ÃÂÃÂªÃÂÃÂÃÂÃÂ±ÃÂÃÂ</button>' +
    '<button class="vb' + (vm === 'cine' ? ' on' : '') + '" onclick="setView(\'' + key + '\',\'cine\')">ÃÂÃÂ³ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ</button></div>';
  const cls = vm === 'grid' ? 'grid' : (vm === 'story' ? 'rail2' : 'cine');
  return bar + '<div class="' + cls + '">' + part.map(card).join('') + '</div>' + btn;
}

/* ---------- pages ---------- */
function famOf(wid) {
  const fams = window.__FAMILIES || [];
  for (const f of fams) if ((f.worlds || []).includes(wid)) return f;
  return null;
}
function searchBox() {
  return '<div class="topq"><input id="tq" type="search" placeholder="ÃÂÃÂ§ÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ« ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂ ÃÂ¢ÃÂÃÂ ÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂ ÃÂÃÂ£ÃÂÃÂ ÃÂÃÂ¥ÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂÃÂÃÂ²ÃÂÃÂ" autocomplete="off"></div>';
}
function wireSearch() {
  const q = $('#tq');
  if (!q) return;
  q.addEventListener('focus', () => { loadGlobal(); }, { once: true });
  q.addEventListener('input', e => {
    clearTimeout(q._t);
    q._t = setTimeout(() => {
      const v = e.target.value.trim();
      if (v) location.hash = '#/search/' + encodeURIComponent(v);
    }, 220);
  });
}
function home() {
  const ws = (window.__WORLDS || []);
  const live = ws.filter(w => w.status === 'live');
  const fams = (window.__FAMILIES || []).filter(f => (f.worlds || []).some(id => live.some(w => w.id === id)));
  const total = live.reduce((a, w) => a + (w.count || 0), 0);
  return '<div class="hero"><h1>ÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ© ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂ</h1><p>ÃÂÃÂÃÂÃÂ ÃÂÃÂ´ÃÂÃÂÃÂÃÂ¡ ÃÂÃÂÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂ: ÃÂÃÂ³ÃÂÃÂª ÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ§ÃÂÃÂªÃÂÃÂ ÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂ§ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂ£ÃÂÃÂÃÂÃÂ³ÃÂÃÂ§ÃÂÃÂ ÃÂÃÂÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂµÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂªÃÂÃÂ ÃÂÃÂÃÂÃÂ¨ÃÂÃÂ·ÃÂÃÂ§ÃÂÃÂÃÂÃÂ© ÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±.</p>' +
    '<div class="hstats"><div><b>' + arNum(live.length) + '</b><span>ÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ</span></div>' +
    '<div><b>' + arNum(total) + '</b><span>ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' +
    '<div><b>' + arNum(fams.length) + '</b><span>ÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ©</span></div></div></div>' +
    searchBox() +
    recentBlock() +
    '<div class="sec-h"><h2>ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ§ÃÂÃÂª</h2><span>' + arNum(fams.length) + ' ÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ©</span></div>' +
    '<div class="famgrid">' + fams.map(f => {
      const ids = (f.worlds || []).filter(id => live.some(w => w.id === id));
      const cnt = ids.reduce((a, id) => a + ((live.find(w => w.id === id) || {}).count || 0), 0);
      return '<a class="famcard" href="#/f/' + esc(f.id) + '"><div><div class="fn">' + esc(f.ar) + '</div>' +
        '<div class="fd">' + esc(f.desc || '') + '</div></div>' +
        '<div class="fc">' + arNum(ids.length) + '<small>ÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ</small></div>' +
        '<div class="fc">' + arNum(cnt) + '<small>ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</small></div></a>';
    }).join('') + '</div>';
}
function familyView(fid) {
  const fams = window.__FAMILIES || [];
  const f = fams.find(x => x.id === fid);
  if (!f) return '<p class="narr">ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ© ÃÂÃÂºÃÂÃÂÃÂÃÂ± ÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ¯ÃÂÃÂ©.</p>';
  const ws = (window.__WORLDS || []).filter(w => w.status === 'live' && (f.worlds || []).includes(w.id));
  const cnt = ws.reduce((a, w) => a + (w.count || 0), 0);
  return crumbs([{ t: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ±ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©', u: '#/' }, { t: f.ar }]) + searchBox() +
    '<div class="hero"><h1>' + esc(f.ar) + '</h1><p>' + esc(f.desc || '') + '</p>' +
    '<div class="hstats"><div><b>' + arNum(ws.length) + '</b><span>ÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ</span></div>' +
    '<div><b>' + arNum(cnt) + '</b><span>ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div></div></div>' +
    '<div class="wgrid">' + ws.map(w =>
      '<a class="wcard" href="/w/' + esc(w.id) + '/">' +
      '<div class="ph" style="background-image:url(\'' + esc(w.cover || '') + '\')"></div><div class="sh"></div>' +
      '<div class="cap"><b>' + esc(w.ar) + '</b><span>' + arNum(w.count || 0) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div></a>').join('') + '</div>';
}
function worldHome() {
  const _f = famOf(WORLD);
  return crumbs([{ t: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ±ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©', u: '#/' }].concat(_f ? [{ t: _f.ar, u: '#/f/' + _f.id }] : []).concat([{ t: D.ar }])) +
    searchBox() + '<div class="hero">' + (D.cover ? '<div style="position:relative;border-radius:16px;overflow:hidden;margin:0 0 14px"><img src="' + esc(D.cover) + '" alt="" style="width:100%;height:clamp(180px,32vh,320px);object-fit:cover;display:block"><div style="position:absolute;left:0;right:0;bottom:0;padding:14px 14px 12px;background:linear-gradient(180deg,transparent,rgba(0,0,0,.78))"><h1 style="margin:0;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.6)">' + esc(D.ar) + '</h1></div></div>' : '<h1>' + esc(D.ar) + '</h1>') + '<p>' + esc(D.desc || D.tagline || '') + '</p>' +
    '<div class="hstats"><div><b>' + arNum(D.count || ALL.length) + '</b><span>ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' +
    '<div><b>' + arNum(D.sections.length) + '</b><span>ÃÂÃÂÃÂÃÂ³ÃÂÃÂ</span></div>' +
    '<div><b>' + arNum(D.sections.reduce((a, s) => a + s.cats.length, 0)) + '</b><span>ÃÂÃÂªÃÂÃÂµÃÂÃÂÃÂÃÂÃÂÃÂ</span></div></div>' +
    '<div class="btnrow"><a class="btn" href="#/index">ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂ³</a><a class="btn ghost" href="#/search">ÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ«</a>' +
    '<a class="btn ghost" href="#/play/all/all">ÃÂ¢ÃÂÃÂ¶ ÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¶ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ´ÃÂÃÂ±ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ­</a></div></div>' +
    '<div class="sec-h"><h2>ÃÂÃÂ£ÃÂÃÂ¨ÃÂÃÂ±ÃÂÃÂ² ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂ§ÃÂÃÂµÃÂÃÂ±</h2><span>' + arNum(12) + ' ÃÂÃÂÃÂÃÂ ' + arNum(ALL.length) + '</span></div>' +
    grid(ALL.slice(0, 12)) +
    D.sections.map(s => '<div class="sec-h"><h2>' + esc(s.ar) + '</h2>' +
      '<span>' + arNum(s.cats.reduce((a, c) => a + c.items.length, 0)) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' +
      '<div class="wgrid">' + s.cats.map(c =>
        '<a class="wcard" href="#/c/' + esc(s.id) + '/' + esc(c.id) + '">' +
        (c.cover ? '<div class="ph" style="background-image:url(\'' + esc(c.cover) + '\')"></div>' : '') +
        '<div class="sh"></div><div class="cap"><b>' + esc(c.ar) + '</b><span>' + arNum(c.items.length) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div></a>').join('') + '</div>').join('');
}
function sectionView(sid) {
  const s = SEC[sid]; if (!s) return '<p class="narr">ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂ ÃÂÃÂºÃÂÃÂÃÂÃÂ± ÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ¯.</p>';
  return searchBox() + crumbs([{ t: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ±ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©', u: '#/' }, { t: D.ar, u: '#/' }, { h: s.ar }]) +
    '<div class="sec-h"><h2>' + esc(s.ar) + '</h2><span>' + arNum(s.cats.reduce((a, c) => a + c.items.length, 0)) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' +
    '<div class="wgrid">' + s.cats.map(c =>
      '<a class="wcard" href="#/c/' + esc(s.id) + '/' + esc(c.id) + '">' +
      (c.cover ? '<div class="ph" style="background-image:url(\'' + esc(c.cover) + '\')"></div>' : '') +
      '<div class="sh"></div><div class="cap"><b>' + esc(c.ar) + '</b><span>' + arNum(c.items.length) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div></a>').join('') + '</div>';
}
let ARONLY = false;
const FILT = {};
function filterBar(sid, cid, items) {
  const key = sid + '/' + cid;
  const counts = {};
  for (const it of items) for (const f of (it.facts || [])) {
    const v = String(f[1]);
    if (v.length > 22) continue;
    counts[f[0]] = counts[f[0]] || {};
    counts[f[0]][v] = (counts[f[0]][v] || 0) + 1;
  }
  const keys = Object.keys(counts).filter(k => Object.keys(counts[k]).length >= 2 && Object.keys(counts[k]).length <= 40)
    .sort((a, b) => Object.keys(counts[b]).length - Object.keys(counts[a]).length).slice(0, 3);
  if (!keys.length) return '';
  const cur = FILT[key] || {};
  return '<div class="filters">' + keys.map(k => {
    const vals = Object.keys(counts[k]).sort((a, b) => counts[k][b] - counts[k][a]);
    return '<select data-fk="' + esc(k) + '"><option value="">' + esc(k) + ': ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ</option>' +
      vals.map(v => '<option value="' + esc(v) + '"' + (cur[k] === v ? ' selected' : '') + '>' + esc(v) + ' (' + arNum(counts[k][v]) + ')</option>').join('') + '</select>';
  }).join('') + '</div>';
}
function categoryView(sid, cid) {
  const s = SEC[sid], c = s && CAT[sid + '/' + cid];
  if (!c) return '<p class="narr">ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂµÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂºÃÂÃÂÃÂÃÂ± ÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ¯.</p>';
  let items = c.items.slice();
  if (ARONLY) items = items.filter(i => i.ar && /[\u0600-\u06FF]/.test(i.ar));
  items.sort((a, b) => {
    const aa = a.ar && /[\u0600-\u06FF]/.test(a.ar) ? 0 : 1, bb = b.ar && /[\u0600-\u06FF]/.test(b.ar) ? 0 : 1;
    return aa - bb || String(a.ar || a.en || '').localeCompare(String(b.ar || b.en || ''), 'ar');
  });
  const fbar = filterBar(sid, cid, items);
  const fv = FILT[sid + '/' + cid] || {};
  if (Object.keys(fv).length) {
    items = items.filter(i => Object.keys(fv).every(k => (i.facts || []).some(f => f[0] === k && String(f[1]) === fv[k])));
  }
  return searchBox() + crumbs([{ t: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ±ÃÂÃÂ¦ÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ©', u: '#/' }, { t: D.ar, u: '#/' }, { t: s.ar, u: '#/s/' + s.id }, { h: c.ar }]) +
    '<div class="sec-h"><h2>' + esc(c.ar) + '</h2><span>' + arNum(items.length) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' +
    '<div class="btnrow"><button class="btn ghost" id="aronly">' + (ARONLY ? 'ÃÂ¢ÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ·' : 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ·') + '</button>' +
    '<a class="btn" href="#/play/' + esc(s.id) + '/' + esc(c.id) + '">ÃÂ¢ÃÂÃÂ¶ ÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¶ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ´ÃÂÃÂ±ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ­</a>' +
    '<a class="btn ghost" href="#/index">ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂ³</a><a class="btn ghost" href="#/search">ÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ«</a></div>' +
    fbar + grid(items);
}
function rememberItem(id) {
  try {
    const k = 'wa_recent';
    let a = JSON.parse(localStorage.getItem(k) || '[]');
    a = a.filter(x => x.id !== id);
    a.unshift({ id: id, w: WORLD || '', ar: (IDX[id] || {}).ar || '', img: (IDX[id] || {}).loc || (IDX[id] || {}).img || '' });
    localStorage.setItem(k, JSON.stringify(a.slice(0, 8)));
  } catch (e) {}
}
function recentBlock() {
  let a = [];
  try { a = JSON.parse(localStorage.getItem('wa_recent') || '[]'); } catch (e) {}
  if (!a.length) return '';
  return '<div class="sec-h"><h2>ÃÂÃÂ¢ÃÂÃÂ®ÃÂÃÂ± ÃÂÃÂÃÂÃÂ§ ÃÂÃÂªÃÂÃÂµÃÂÃÂÃÂÃÂ­ÃÂÃÂªÃÂÃÂ</h2><span>' + arNum(a.length) + '</span></div>' +
    '<div class="wgrid">' + a.map(x =>
      '<a class="wcard" href="/w/' + esc(x.w) + '/#/i/' + esc(x.id) + '">' +
      (x.img ? '<div class="ph" style="background-image:url(\'' + esc(imgUrl(x.img, 500)) + '\')"></div>' : '') +
      '<div class="sh"></div><div class="cap"><b>' + esc(x.ar || x.id) + '</b><span>' + esc(x.w) + '</span></div></a>').join('') + '</div>';
}
function itemView(id) {
  rememberItem(id);
  const it = IDX[id]; if (!it) return '<p class="narr">ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ± ÃÂÃÂºÃÂÃÂÃÂÃÂ± ÃÂÃÂÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂ¯.</p>';
  const s = SEC[it.sec], c = CAT[it.sec + '/' + it.cat];
  const title = (it.ar && /[\u0600-\u06FF]/.test(it.ar)) ? it.ar : (it.en || '');
  const lat = it.en && it.en !== title ? it.en : (it.sci || '');
  const imgs = (it.imgs && it.imgs.length ? it.imgs : (it.img ? [it.img] : []));
  const deck = imgs.slice(0, 4).map((u, i) => {
    const im = '<img referrerpolicy="no-referrer" class="dcard d' + i + (isSens(it) ? ' blurred' : '') + '" src="' + esc(imgUrl(u, 320)) + '" alt="" loading="lazy" onerror="this.remove()">';
    return isSens(it) ? wrapImg(im, it) : im;
  }).join('');
  const arType = (it.types || []).find(t => /[\u0600-\u06FF]/.test(t));
  const fam = arType || (c ? c.ar : '') || ((it.types && it.types[0]) || '');
  return '<div class="sp-top"><button class="chip-btn" onclick="history.back()">ÃÂ¢ÃÂÃÂ© ÃÂÃÂ±ÃÂÃÂ¬ÃÂÃÂÃÂÃÂ¹</button>' +
    '<a class="chip-btn" href="#/c/' + esc(it.sec) + '/' + esc(it.cat) + '">ÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂ³ ' + esc(c ? c.ar : '') + '</a>' +
    '<span class="chip-name">' + esc(title) + '</span></div>' +
    '<div class="sp-main">' +
      '<div class="hero2' + (/^OL-/.test(it.id) ? ' coverfit' : '') + '">' + (imgs[0] ? wrapImg('<img referrerpolicy="no-referrer" class="' + (isSens(it) ? 'blurred' : '') + '" src="' + esc(imgUrl(imgs[0], 800)) + '" alt="' + esc(title) + '" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=this.src.replace(/width=\\d+/,\'width=640\');}else{this.style.display=\'none\'}">', it) : '') +
        '<div class="veil2"></div>' +
        '<div class="names"><h1>' + esc(title) + '</h1>' + (lat ? '<div class="lat ltr">' + esc(lat) + '</div>' : '') + '</div>' +
      (it.num ? '<div class="ibox2"><b class="big">' + esc(it.num.v) + '</b><span class="bigu">' + esc(it.num.k) + '</span>' +
        (it.line ? '<p class="oneline">' + esc(it.line) + '</p>' : '') +
        '<p class="think">ÃÂÃÂÃÂÃÂ ÃÂÃÂªÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ ÃÂÃÂ¥ÃÂÃÂ ' + esc(it.num.k) + ' ' + esc(it.num.v) + 'ÃÂÃÂ</p></div>' : '') +
      '</div>' +
      '<div class="deckwrap">' + (imgs.length > 1 && deck ? '<div class="deck">' + deck + '</div>' : '') +
        '<div class="famline"><i></i>' + esc(fam) + ':</div>' +
        '</div>' +
    '</div>' +

    (((it.facts && it.facts.length) || it.sci) ? '<div class="talkcard"><div class="hd"><span>ÃÂ¢ÃÂÃÂ</span> ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ§ÃÂÃÂµÃÂÃÂÃÂÃÂ§ÃÂÃÂª</div><div class="specgrid">' +
      (it.sci ? '<div class="prow"><span>ÃÂÃÂ§ÃÂÃÂÃÂÃÂ§ÃÂÃÂ³ÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂÃÂÃÂ</span><b class="ltr">' + esc(it.sci) + '</b></div>' : '') +
      (it.facts || []).slice(0, 12).map(f => '<div class="prow"><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>').join('') + '</div></div>' : '') +
    (it.geo ? '<div class="talkcard"><div class="hd"><span>ÃÂ¢ÃÂÃÂ</span> ÃÂÃÂ§ÃÂÃÂÃÂÃÂ®ÃÂÃÂ±ÃÂÃÂÃÂÃÂ·ÃÂÃÂ©</div><div class="mapwrap"><iframe loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=' +
      (it.geo[1] - 0.6) + '%2C' + (it.geo[0] - 0.35) + '%2C' + (it.geo[1] + 0.6) + '%2C' + (it.geo[0] + 0.35) +
      '&amp;layer=mapnik&amp;marker=' + it.geo[0] + '%2C' + it.geo[1] + '" title="ÃÂÃÂ®ÃÂÃÂ±ÃÂÃÂÃÂÃÂ·ÃÂÃÂ©"></iframe></div></div>' : '') +
    (it.cartridge ? '<div class="talkcard"><div class="hd"><span>ÃÂ¢ÃÂÃÂ</span> ÃÂÃÂ§ÃÂÃÂÃÂÃÂ·ÃÂÃÂÃÂÃÂÃÂÃÂ©</div>' +
      '<div class="cart"><img src="' + esc(it.cartridge.img || '') + '" alt="" loading="lazy" onerror="this.remove()">' +
      '<div><b>' + esc(it.cartridge.ar || '') + '</b><span class="ltr">' + esc(it.cartridge.qid || '') + '</span></div></div></div>' : '') +
    (it.audio ? '<div class="talkcard"><div class="hd"><span>ÃÂ¢ÃÂÃÂ</span> ÃÂÃÂ§ÃÂÃÂÃÂÃÂµÃÂÃÂÃÂÃÂª</div>' +
      '<audio controls preload="none" style="width:100%" src="' + esc(it.audio) + '"></audio>' +
      (it.audio ? '<div class="anote">ÃÂÃÂµÃÂÃÂÃÂÃÂª ÃÂÃÂªÃÂÃÂ¹ÃÂÃÂ¨ÃÂÃÂÃÂÃÂ±ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂ´ ÃÂÃÂªÃÂÃÂ³ÃÂÃÂ¬ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ± ÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂ</div>' : '') + '</div>' : '') +
    (it.video ? '<div class="talkcard"><div class="hd"><span>ÃÂ¢ÃÂÃÂ</span> ÃÂÃÂÃÂÃÂÃÂÃÂ¯ÃÂÃÂÃÂÃÂ</div>' +
      '<video controls preload="none" playsinline style="width:100%;border-radius:12px" src="' + esc(it.video) + '"></video></div>' : '') +
    (imgs.length > 1 ? '<div class="talkcard"><div class="hd"><span>ÃÂ¢ÃÂÃÂ</span> ÃÂÃÂµÃÂÃÂÃÂÃÂ±</div><div class="gal">' +
      imgs.map(u => '<a href="' + esc(imgUrl(u, 1200)) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(imgUrl(u, 320)) +
        '" alt="" onerror="this.closest(\'a\').remove()"></a>').join('') + '</div></div>' : '') +
    suggest(it) +
    '<a class="playbar" href="#/play/' + esc(it.sec) + '/' + esc(it.cat) + '">ÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¶ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ´ÃÂÃÂ±ÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ­</a>';
}
function suggest(it) {
  const c = CAT[it.sec + '/' + it.cat]; if (!c) return '';
  const others = c.items.filter(x => x.id !== it.id).slice(0, 6);
  if (!others.length) return '';
  return '<div class="sugg-h">ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂ±ÃÂÃÂ§ÃÂÃÂ­ÃÂÃÂ§ÃÂÃÂª: <b>ÃÂÃÂ­ÃÂÃÂªÃÂÃÂª ÃÂÃÂªÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂ© ÃÂÃÂÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ³ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ©</b></div>' +
    '<div class="sugg">' + others.slice(0,3).map(x => '<a class="scard" href="#/i/' + esc(x.id) + '">' +
      (x.img ? wrapImg('<img referrerpolicy="no-referrer" class="' + (isSens(x) ? 'blurred' : '') + '" src="' + esc(imgUrl(x.img, 500)) + '" alt="" loading="lazy" onerror="this.remove()">', x) : '') +
      '<span class="scap"><b>' + esc(x.ar || x.en || '') + '</b>' + (x.num ? '<b class="scnum">' + esc(x.num.v) + '<i>' + esc(x.num.k) + '</i></b>' : '') + '</span></a>').join('') + '</div>';
}
function indexView() {
  const list = ALL.slice().sort((a, b) => String(a.ar || a.en || '').localeCompare(String(b.ar || b.en || ''), 'ar'));
  const letters = {};
  list.forEach(it => { const t = (it.ar || it.en || '?').trim(); const k = t.charAt(0); (letters[k] = letters[k] || []).push(it); });
  const keys = Object.keys(letters).sort((a, b) => a.localeCompare(b, 'ar'));
  return crumbs([{ t: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ', u: '#/' }, { t: D.ar, u: '#/' }, { h: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂ³' }]) +
    '<div class="sec-h"><h2>ÃÂÃÂ§ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ±ÃÂÃÂ³</h2><span>' + arNum(list.length) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' +
    '<div class="letters">' + keys.map(k => '<a class="chip-btn" href="#/index/' + encodeURIComponent(k) + '">' + esc(k) + '</a>').join('') + '</div>' +
    keys.map(k => '<div class="sec-h" id="L-' + esc(k) + '"><h2>' + esc(k) + '</h2><span>' + arNum(letters[k].length) + '</span></div>' +
      '<div class="ialist">' + letters[k].map(it => '<a href="#/i/' + esc(it.id) + '">' + esc(it.ar || it.en) + '</a>').join('') + '</div>').join('');
}
async function loadGlobal() {
  if (GIDX) return GIDX;
  try { GIDX = await (await fetch('/data/search.json')).json(); } catch (e) { GIDX = []; }
  return GIDX;
}
function searchView(q) {
  q = (q || '').trim();
  const nq = stem(q);
  let res = nq && GIDX ? GIDX.filter(x => {
    const na = stem(x[1] || ''), ne = norm(x[2] || ''), nx = norm(x[5] || '');
    return (na && na.includes(nq)) || (ne && ne.includes(nq)) || (nx && nx.includes(nq));
  }).map(x => ({ id: x[0], ar: x[1], en: x[2], w: x[3] })) : [];
  res.sort((a, b) => {
    const a0 = stem(a.ar || '').indexOf(nq) === 0 ? 0 : 1, b0 = stem(b.ar || '').indexOf(nq) === 0 ? 0 : 1;
    if (a0 !== b0) return a0 - b0;
    const ai = stem(a.ar || '').includes(nq) ? 0 : 1, bi = stem(b.ar || '').includes(nq) ? 0 : 1;
    return ai - bi;
  });
  let body;
  if (!q) body = '<p class="narr">ÃÂÃÂ§ÃÂÃÂÃÂÃÂªÃÂÃÂ¨ ÃÂÃÂ§ÃÂÃÂ³ÃÂÃÂ ÃÂÃÂ£ÃÂÃÂ ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ± ÃÂÃÂ¨ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ±ÃÂÃÂ¨ÃÂÃÂ ÃÂÃÂ£ÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¥ÃÂÃÂÃÂÃÂ¬ÃÂÃÂÃÂÃÂÃÂÃÂ²ÃÂÃÂ.</p>';
  else if (res.length) body = '<div class="sres">' + res.slice(0, 300).map(r =>
    '<a class="srow" href="/w/' + esc(r.w) + '/#/i/' + esc(r.id) + '"><b>' + esc(r.ar || r.en) + '</b>' +
    '<span class="ltr">' + esc(r.en || '') + '</span></a>').join('') + '</div>';
  else {
    const seen = new Set(); const close = [];
    (GIDX || []).forEach(x => {
      const k = stem(x[1] || ''); if (!k || seen.has(k)) return; seen.add(k);
      if (k.length > 1 && (k.includes(nq.slice(0, 2)) || nq.includes(k.slice(0, 2)))) close.push(x[1]);
    });
    body = close.length ? '<p class="narr">ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ´ ÃÂÃÂÃÂÃÂªÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ¬ ÃÂÃÂÃÂÃÂ·ÃÂÃÂ§ÃÂÃÂ¨ÃÂÃÂÃÂÃÂ©. ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ ÃÂÃÂªÃÂÃÂÃÂÃÂµÃÂÃÂ¯: ' +
      close.slice(0, 8).map(t => '<a class="chip-btn" href="#/search/' + encodeURIComponent(t) + '">' + esc(t) + '</a>').join(' ') + '</p>'
      : '<p class="narr">ÃÂÃÂÃÂÃÂÃÂÃÂÃÂÃÂ´ ÃÂÃÂÃÂÃÂªÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ¬.</p>';
  }
  return crumbs([{ t: 'ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ', u: '#/' }, { h: 'ÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ«' }]) +
    '<div class="searchbox"><input id="q" type="search" placeholder="ÃÂÃÂ§ÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ« ÃÂÃÂÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¹ÃÂÃÂ§ÃÂÃÂÃÂÃÂ ÃÂÃÂÃÂÃÂÃÂÃÂ" value="' + esc(q) + '"></div>' +
    (q ? '<div class="sec-h"><h2>ÃÂÃÂÃÂÃÂªÃÂÃÂ§ÃÂÃÂ¦ÃÂÃÂ¬ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ«</h2><span>' + arNum(res.length) + ' ÃÂÃÂ¹ÃÂÃÂÃÂÃÂµÃÂÃÂ±</span></div>' : '') + body;
}

/* ---------- router ---------- */
function render() {
  const h = location.hash.replace(/^#/, '') || '/';
  const p = h.split('/').filter(Boolean);
  const v = $('#view');
  if (p[0] === 'i') v.innerHTML = itemView(p[1]);
  else if (p[0] === 'c') v.innerHTML = categoryView(p[1], p[2]);
  else if (p[0] === 'f') v.innerHTML = familyView(p[1]);
  else if (p[0] === 's') v.innerHTML = sectionView(p[1]);
  else if (p[0] === 'index') v.innerHTML = indexView();
  else if (p[0] === 'search') { const q = decodeURIComponent(p.slice(1).join('/'));
    if (!GIDX) { v.innerHTML = '<p class="narr">ÃÂÃÂ¬ÃÂÃÂ§ÃÂÃÂ±ÃÂÃÂ ÃÂÃÂ§ÃÂÃÂÃÂÃÂ¨ÃÂÃÂ­ÃÂÃÂ«ÃÂ¢ÃÂÃÂ¦</p>'; loadGlobal().then(() => { if (location.hash.indexOf('#/search') === 0) render(); }); return; }
    v.innerHTML = searchView(q); }
  else if (p[0] === 'play') { v.innerHTML = D ? worldHome() : home(); playRoute(p[1], p[2]); return; }
  else v.innerHTML = D ? worldHome() : home();
  wireSearch();
  const fkey = (location.hash.match(/#\/c\/([^/]+)\/([^/]+)/) || []).slice(1).join('/');
  document.querySelectorAll('.filters select').forEach(sel => {
    sel.onchange = () => {
      FILT[fkey] = FILT[fkey] || {};
      if (sel.value) FILT[fkey][sel.dataset.fk] = sel.value; else delete FILT[fkey][sel.dataset.fk];
      SHOWN[location.hash] = 60; render();
    };
  });
  const q = $('#q');
  if (q) q.addEventListener('input', e => { clearTimeout(q._t); q._t = setTimeout(() => { location.hash = '#/search/' + encodeURIComponent(e.target.value); }, 300); });
  const ar = $('#aronly'); if (ar) ar.onclick = () => { ARONLY = !ARONLY; render(); };
  if (p[0] === 'index' && p[1]) { const el = document.getElementById('L-' + decodeURIComponent(p[1])); if (el) el.scrollIntoView(); }
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function playRoute(sid, cid) {
  const list = sid === 'all' ? ALL.slice() : ((CAT[sid + '/' + cid] || { items: [] }).items || []);
  if (list.length) slideshow(list, 0);
}

async function boot() {
  try { window.__FAMILIES = await (await fetch('/data/families.json')).json(); } catch (e) { window.__FAMILIES = []; }
  if (!WORLD) {
    try { window.__WORLDS = await (await fetch('/data/worlds.json')).json(); } catch (e) { window.__WORLDS = []; }
  } else {
    try { D = await (await fetch('/data/' + WORLD + '.json')).json(); } catch (e) { D = null; }
    if (D) {
      D.sections.forEach(s => {
        SEC[s.id] = s;
        s.cats.forEach(c => {
          CAT[s.id + '/' + c.id] = c;
          c.items.forEach(it => { it.sec = s.id; it.cat = c.id; IDX[it.id] = it; ALL.push(it); });
        });
      });
    }
  }
  render();
}
window.addEventListener('hashchange', render);
boot();

/* __CVHERO: ØµÙØ±Ø© ØºÙØ§Ù Ø§ÙØ¹Ø§ÙÙ */
(function(){ if(window.__CVHERO) return; window.__CVHERO=1;
 var tries=0; var iv=setInterval(function(){ if(++tries>40){clearInterval(iv);return;} if(!document.querySelector('.hero')) return; clearInterval(iv); try{ fetch('/data/worlds.json',{cache:'force-cache'}).then(function(r){return r.json();}).then(function(list){
  var m=location.pathname.match(/\/w\/([^\/]+)\//); if(!m) return;
  var w=(list||[]).filter(function(x){return x.id===m[1];})[0]; if(!w||!w.cover) return;
  var hero=document.querySelector('.hero'); if(!hero||hero.querySelector('img')) return;
  var h1=hero.querySelector('h1'); if(!h1) return;
  var box=document.createElement('div'); box.style.cssText='position:relative;border-radius:16px;overflow:hidden;margin:0 0 14px';
  var img=document.createElement('img'); img.src=w.cover; img.alt=w.ar||''; img.loading='eager';
  img.style.cssText='width:100%;height:clamp(180px,32vh,320px);object-fit:cover;display:block';
  var ov=document.createElement('div'); ov.style.cssText='position:absolute;left:0;right:0;bottom:0;padding:14px 14px 12px;background:linear-gradient(180deg,transparent,rgba(0,0,0,.78))';
  h1.style.cssText='margin:0;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.6)';
  ov.appendChild(h1); box.appendChild(img); box.appendChild(ov); hero.insertBefore(box,hero.firstChild);
 }).catch(function(){}); }catch(e){} },120);
})();

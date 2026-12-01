(function () {
  'use strict';
  function parseNum(src) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-'), m;
    function n(t) { if (!/^(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(t)) throw new Error('bad'); var p = t.split('/'); var v = parseFloat(p[0]); if (p[1]) { if (!+p[1]) throw new Error('bad'); v /= parseFloat(p[1]); } return v; }
    m = /^(.*?)√\(?([^()]+)\)?$/.exec(s);
    if (m) { var r = Math.sqrt(n(m[2])); return m[1] ? n(m[1]) * r : r; }
    return n(s);
  }
  // the program, statement by statement (COMP, angle unit Deg)
  function run(a, b, c, d) {
    var ev = [{ t: 'in', v: 'A', x: a }, { t: 'in', v: 'B', x: b }, { t: 'in', v: 'C', x: c }, { t: 'in', v: 'D', x: d }];
    var rd = Math.PI / 180, u;
    if (d === 0) {
      u = (a * a + b * b - c * c) / (2 * a * b);
      if (!(u >= -1 && u <= 1)) { ev.push({ t: 'err' }); return { ev: ev, err: true }; }
      d = Math.acos(u) / rd;
    }
    var px = a * Math.cos(d * rd) - b, py = a * Math.sin(d * rd);
    if (px === 0 && py === 0) { ev.push({ t: 'err' }); return { ev: ev, err: true }; }
    var th = Math.atan2(py, px) / rd;
    ev.push({ t: 'out', x: Math.sqrt(px * px + py * py), lab: '邊 c' }, { t: 'out', x: 180 - th, lab: '∠A' }, { t: 'out', x: th - d, lab: '∠B' }, { t: 'end', x: d, lab: '∠C' });
    return { ev: ev, err: false };
  }
  function fmt(x) {
    if (Math.abs(x) < 1e-9) x = 0;
    return String(Number(x.toPrecision(10))).replace(/-/g, '−');
  }
  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    '⇒': ['⇒', ['Prog', '▶', '1']], '=': ['=', ['Prog', '▶', '2']],
    'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']],
    'D': ['D', ['ALPHA', 'sin']], 'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']],
    '+': ['+', ['+']], '−': ['−', ['−']], '÷': ['÷', ['÷']], '(': ['(', ['(']], ')': [')', [')']], '²': ['²', ['x²']], ',': [',', [',']],
    'cos(': ['cos(', ['cos']], 'sin(': ['sin(', ['sin']], 'cos⁻¹(': ['cos⁻¹(', ['SHIFT', 'cos']], 'Pol(': ['Pol(', ['SHIFT', '+']], '°': ['°', ['SHIFT', 'Ans', '1']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };
  function sp(s) { return s.split(' '); }
  var STEPS = [
    { parts: [{ rep: ['A', 'B', 'C', 'D'] }], tip: 'A、B、C 係邊 a、b、c，D 係 ∠C 嘅度數。' },
    { parts: [sp('D = 0 ⇒ cos⁻¹( ( A ² + B ² − C ² )')], tip: '⇒ 係 Prog ▶ 1，= 係 Prog ▶ 2。意思：D 係 0 先做後面。' },
    { parts: [sp('÷ ( 2 A B → D :')], tip: '2AB 之間唔使乘號。÷( 嘅括號唔使閂。' },
    { parts: [sp('Pol( A cos( D ) − B , A sin( D :')], tip: 'Pol( 係 SHIFT 再撳印住 Pol( 嗰粒鍵。逗號係印住 , 嗰粒鍵。A 後面直接寫 cos(，唔使乘號。Pol( 同 cos( 嘅括號都唔使閂。' },
    { parts: [sp('X ◢')], tip: '出 c。X 係 ALPHA ) 。' },
    { parts: [sp('1 8 0 ° − Y ◢')], tip: '出 ∠A。° 係 SHIFT Ans 開 DRG▸ 選單再撳 1。Y 係 ALPHA , 。' },
    { parts: [sp('Y − D ◢')], tip: '出 ∠B。◢ 後面唔使加 :。' },
    { parts: [sp('D')], tip: '出 ∠C。入完撳 MODE 返出去。' }
  ];
  function flat(S) {
    var t = [];
    S.parts.forEach(function (p) { if (p.rep) p.rep.forEach(function (l) { t.push('?', '→', l, ':'); }); else t = t.concat(p); });
    return t;
  }
  function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/ :/g, ':'); }
  STEPS.forEach(function (S) { S.toks = flat(S); S.code = codeOf(S.toks); S.bytes = S.toks.length; });
  var TOTAL = STEPS.reduce(function (a, S) { return a + S.bytes; }, 0);
  var STMTS = [], cur0 = [];
  STEPS.forEach(function (S) { S.toks.forEach(function (k) { cur0.push(k); if (k === ':' || k === '◢') { STMTS.push(codeOf(cur0)); cur0 = []; } }); });
  if (cur0.length) STMTS.push(codeOf(cur0));
  window.SssEngine = { run: run, fmt: fmt, STMTS: STMTS, TOTAL: TOTAL };
  if (typeof document === 'undefined') return;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  function kc(k) { return '<kbd class="kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '') + '"' + '>' + esc(k) + '</kbd>'; }
  function tex(el) { if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' }); }
  document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = TOTAL; });
  function grp(k) { return '<span class="grp"><span class="glab">' + esc(TOK[k][0].trim()) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>'; }
  function repHTML(L) {
    var g = grp('?') + grp('→') + '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
    return '<div class="rep"><p class="rep-note">同一組鍵撳 ' + L.length + ' 次，字母順序係 ' + L.join('、') + '</p><div class="keys">' + g + '</div><div class="letters">' +
      L.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('') + '</div></div>';
  }
  function keysHTML(S) { return S.parts.map(function (p) { return p.rep ? repHTML(p.rep) : '<div class="keys">' + p.map(grp).join('') + '</div>'; }).join(''); }

  var KEY = 'sss64.steps', done = STEPS.map(function () { return false; });
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } }
  document.getElementById('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y'].map(function (l) { return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>'; }).join('');
  var linesEl = document.getElementById('lines');
  linesEl.innerHTML = STEPS.map(function (S, i) {
    return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label><div><div class="line-head"><span class="ln-no">0' + (i + 1) +
      '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' + keysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
  }).join('');
  document.getElementById('fullListing').textContent = STMTS.join('\n');
  function refresh() {
    var n = 0, b = 0;
    STEPS.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
    linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
    document.getElementById('progBar').style.width = (100 * b / TOTAL) + '%';
    document.getElementById('progText').textContent = n === STEPS.length ? '全部 ' + n + ' 組入晒，共 ' + TOTAL + ' 步。' : n + ' / ' + STEPS.length + ' 組，' + b + ' / ' + TOTAL + ' 步';
  }
  linesEl.addEventListener('change', function (e) { var li = e.target.closest('.line'); if (!li) return; done[+li.dataset.i] = e.target.checked; save(); refresh(); });
  linesEl.addEventListener('click', function (e) {
    if (e.target.closest('.tick')) return;
    var li = e.target.closest('.line'); if (!li) return;
    done[+li.dataset.i] = !done[+li.dataset.i]; save(); refresh();
  });
  document.getElementById('resetProg').addEventListener('click', function () { done = STEPS.map(function () { return false; }); save(); refresh(); });
  refresh();

  var focus = document.getElementById('focus'), cur = 0, lastFocus = null, $ = function (i) { return document.getElementById(i); };
  function renderFocus() {
    var S = STEPS[cur], before = 0;
    for (var i = 0; i < cur; i++) before += STEPS[i].bytes;
    $('focusTitle').textContent = '第 ' + (cur + 1) + ' / ' + STEPS.length + ' 組';
    $('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + TOTAL + ' 步';
    $('focusBar').style.width = (100 * before / TOTAL) + '%';
    $('focusCode').textContent = S.code;
    $('focusKeys').innerHTML = keysHTML(S);
    $('focusTip').innerHTML = S.tip || '';
    $('focusPrev').disabled = cur === 0;
    $('focusNext').textContent = cur === STEPS.length - 1 ? '入咗，完成' : '入咗，下一組';
  }
  function closeFocus() {
    focus.hidden = true; document.body.style.overflow = ''; refresh();
    var li = linesEl.querySelector('[data-i="' + cur + '"]'); if (li) li.scrollIntoView({ block: 'center' });
    if (lastFocus) lastFocus.focus();
  }
  $('openFocus').addEventListener('click', function () {
    lastFocus = document.activeElement; cur = done.indexOf(false); if (cur < 0) cur = 0;
    focus.hidden = false; document.body.style.overflow = 'hidden'; renderFocus(); $('focusNext').focus();
  });
  $('closeFocus').addEventListener('click', closeFocus);
  $('focusPrev').addEventListener('click', function () { if (cur > 0) { cur--; renderFocus(); } });
  $('focusNext').addEventListener('click', function () {
    done[cur] = true; save();
    if (cur < STEPS.length - 1) { cur++; renderFocus(); } else { closeFocus(); $('use').scrollIntoView(); }
  });
  document.addEventListener('keydown', function (e) { if (!focus.hidden && e.key === 'Escape') closeFocus(); });

  // LCD stepper
  var INH = { A: '邊 a', B: '邊 b', C: '邊 c（SAS 入 0）', D: '∠C 度數（SSS 入 0）' };
  function frames(res) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
    res.ev.forEach(function (e) {
      if (e.t === 'in') f.push({ top: e.v + '?', bot: fmt(e.x), hint: '輸入' + INH[e.v] + ' = ' + fmt(e.x) + '，撳 EXE' });
      else if (e.t === 'out') f.push({ top: '', bot: fmt(e.x), disp: true, hint: e.lab + ' = ' + fmt(e.x) + (e.lab === '邊 c' ? '' : '°') + '，撳 EXE 繼續' });
      else if (e.t === 'end') f.push({ top: '', bot: fmt(e.x), hint: e.lab + ' = ' + fmt(e.x) + '°（程式完）' });
      else f.push({ top: 'Math ERROR', bot: '', hint: 'Math ERROR：三條邊砌唔成三角形，或者 c 同 ∠C 都係 0' });
    });
    return f;
  }
  function Stepper(lcd, hint) { this.lcd = lcd; this.hint = hint; this.f = []; this.i = 0; }
  Stepper.prototype.load = function (res) { this.f = frames(res); this.i = 0; this.show(); };
  Stepper.prototype.show = function () {
    var fr = this.f[this.i]; if (!fr) return;
    this.lcd.querySelector('.lcd-top').textContent = fr.top;
    this.lcd.querySelector('.lcd-bot').textContent = fr.bot;
    this.lcd.querySelector('[data-ind="disp"]').classList.toggle('on', !!fr.disp);
    if (this.hint) this.hint.textContent = (this.i + 1) + ' / ' + this.f.length + '：' + fr.hint;
  };
  Stepper.prototype.exe = function () { this.i = this.i < this.f.length - 1 ? this.i + 1 : 0; this.show(); };
  Stepper.prototype.restart = function () { this.i = 0; this.show(); };

  (function () {
    var st = new Stepper($('heroLcd'), null);
    st.load(run(8, 5, 0, 60));
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { st.i = st.f.length - 1; st.show(); return; }
    var timer;
    function tick() { st.exe(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 850); }
    timer = setTimeout(tick, 1200);
  })();

  // try it
  var VALS = ['8', '5', '0', '60'], HEADS = ['邊 a', '邊 b', '邊 c', '∠C（度）'], gridEl = $('grid'), tryRes = $('tryResult'), tryStep = new Stepper($('tryLcd'), $('tryHint'));
  gridEl.innerHTML = '<div class="grow g4">' + HEADS.map(function (h, i) {
    return '<label class="cell"><span class="gh">' + h + '</span><input data-i="' + i + '" value="' + VALS[i] + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + h + '"></label>';
  }).join('') + '</div><p class="note">試玩框用度（Deg）。SAS：c 入 0。SSS：∠C 入 0。邊長可以入整數、小數、分數（<code>1/3</code>），或者根號（<code>√29</code>、<code>2√3</code>）。</p>';
  function computeTry() {
    var bad = false, v = [];
    gridEl.querySelectorAll('input').forEach(function (el) {
      var ok = true, i = +el.dataset.i;
      try { v[i] = parseNum(el.value); if (!(v[i] >= 0) || (i < 2 && !(v[i] > 0)) || (i === 3 && v[i] >= 180)) throw 0; } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。邊 a、b 要係正數，邊 c 可以係 0，角要喺 0 至 180 之間。</p>'; return; }
    var res = run(v[0], v[1], v[2], v[3]);
    tryStep.load(res);
    if (res.err) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：三條邊砌唔成三角形，或者 c 同 ∠C 都係 0。</p></div>'; return; }
    tryRes.innerHTML = '<div class="scroll"><table class="io"><thead><tr><th>次序</th><th>計數機出</th><th>意思</th></tr></thead><tbody>' +
      res.ev.filter(function (e) { return e.t === 'out' || e.t === 'end'; }).map(function (e, k) { return '<tr><td>' + (k + 1) + '</td><td class="num">' + fmt(e.x) + '</td><td>' + e.lab + (k ? '（度）' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  gridEl.addEventListener('input', computeTry);
  $('try').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'exe') tryStep.exe(); else tryStep.restart();
  });
  computeTry();

  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.tabs a'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) tabLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section').forEach(function (s) { io.observe(s); });
  }
  tex(document.body);
})();

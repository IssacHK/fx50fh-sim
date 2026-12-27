(function () {
  'use strict';

  // ---------- entry: integer, decimal, a/b ----------
  function parseNum(src) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/┘|⌟/g, '/');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
    var p = s.split('/');
    var v = parseFloat(p[0]);
    if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
    return v;
  }

  // ---------- the program, statement by statement ----------
  // line  a x + b y + c = 0          (b ≠ 0)
  // curve P x² + Q y² + R x + S y + T = 0
  function run(a, b, c, P, Q, R, S, T) {
    var ev = [];
    function inp(v, x) { ev.push({ t: 'in', v: v, x: x }); return x; }
    function out(x, lab) { ev.push({ t: 'out', x: x, lab: lab }); }
    function fail(msg) { ev.push({ t: 'err', msg: msg }); return { ev: ev, pts: null, err: msg }; }
    var A, B, C, D, M, X, Y, Ans;
    A = inp('A', a); B = inp('B', b); C = inp('C', c);
    M = inp('M', P); M = M * (B * B);
    D = inp('D', Q); M = M + D * (A * A);
    X = inp('X', R); Y = inp('Y', S);
    X = A * (B * Y - 2 * C * D) - X * (B * B);
    Ans = C * (C * D - B * Y);
    D = inp('D', T); Y = Ans + D * (B * B);
    var pts = [];
    if (M !== 0) {
      var disc = X * X - 4 * M * Y;
      if (disc < 0) return fail('Math ERROR');
      // 2|M| under the root term, so the smaller x always comes out first, even when M < 0
      D = X / (2 * M) - Math.sqrt(disc) / (2 * Math.abs(M));
      if (B === 0) { out(D, 'x₁'); return fail('Math ERROR'); }
      pts.push([D, -(A * D + C) / B]);
      Ans = X / M - D;
      pts.push([Ans, -(A * Ans + C) / B]);
    } else {
      if (X === 0) return fail('Math ERROR');
      Ans = Y / X;
      if (B === 0) { out(Ans, 'x'); return fail('Math ERROR'); }
      pts.push([Ans, -(A * Ans + C) / B]);
    }
    pts.forEach(function (p, i) {
      var last = i === pts.length - 1, n = pts.length === 1 ? '' : String.fromCharCode(0x2081 + i);
      out(p[0], 'x' + n);
      if (last) ev.push({ t: 'end', x: p[1], lab: 'y' + n });
      else out(p[1], 'y' + n);
    });
    return { ev: ev, pts: pts, err: null };
  }

  // ---------- calculator-style formatting ----------
  function minus(s) { return s.replace(/-/g, '−'); }
  function fmt(x) {
    if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0; // rounding residue that should be 0
    var s = String(Number(x.toPrecision(10)));
    var m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
    if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
    return minus(s);
  }
  function nearFrac(x) {
    for (var d = 1; d <= 60; d++) {
      var n = Math.round(x * d);
      if (Math.abs(x - n / d) < 1e-9 * Math.max(1, Math.abs(x))) return [n, d];
    }
    return null;
  }

  // ---------- program listing ----------
  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    '⇒': ['⇒', ['Prog', '▶', '1']], '=': ['=', ['Prog', '▶', '2']],
    'If': ['If ', ['Prog', '▶', '▶', '▶', '▶', '▶', '1']], 'Then': ['Then ', ['Prog', '▶', '▶', '▶', '▶', '▶', '2']],
    'Else': ['Else ', ['Prog', '▶', '▶', '▶', '▶', '▶', '3']], 'IfEnd': ['IfEnd', ['Prog', '▶', '▶', '▶', '▶', '▶', '4']],
    'Ans': ['Ans', ['Ans']], 'Abs(': ['Abs(', ['SHIFT', ')']], 'M+': [' M+', ['M+']],
    'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
    'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']], 'M': ['M', ['ALPHA', 'M+']],
    '+': ['+', ['+']], '−': ['−', ['−']], '(−)': ['−', ['(−)']], '÷': ['÷', ['÷']],
    '(': ['(', ['(']], ')': [')', [')']], '²': ['²', ['x²']], '√(': ['√(', ['√']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };

  function sp(s) { return s.split(' '); }
  var STEPS = [
    { parts: [{ rep: ['A', 'B', 'C'] }], tip: '直線 ax + by + c = 0 嘅 a、b、c。' },
    { parts: [sp('? → M : M B ² → M :')], tip: '第二條式嘅 x² 係數入落 M。² 係 x² 掣。' },
    { parts: [sp('? → D : D A ² M+ :')], tip: 'y² 係數入落 D。最後嗰下直接撳 M+ 掣（唔使撳 ALPHA，亦唔使 →），就會將 DA² 加入 M。' },
    { parts: [sp('? → X : ? → Y :')], tip: '第二條式嘅 x、y 係數。' },
    { parts: [sp('A ( B Y − 2 C D ) − X B ² → X :')], tip: '兩個 − 都係減號掣。' },
    { parts: [sp('C ( C D − B Y : ? → D : Ans + D B ² → Y :')], tip: '第一句尾嘅括號唔使閂。下一個 D? 入常數項。Ans 係右下角嗰粒 Ans 掣。' },
    { parts: [sp('If M : Then X ÷ 2 M − √( X ² − 4 M Y ) ÷ 2 Abs( M → D ◢')], tip: 'If、Then 喺 Prog 第 6 頁。冇寫 × 嘅乘數會先計過 ÷：÷ 2M 係除以 (2 × M)，÷ 2Abs(M 係除以 2 倍 |M|。Abs( 係 SHIFT )。◢ 後面唔使撳 EXE 加「:」。' },
    { parts: [sp('(−) ( A D + C ) ÷ B ◢ X ÷ M − D :')], tip: '開頭個負號用 (−) 掣，X÷M 後面嗰個係減號。' },
    { parts: [sp('Else Y ÷ X : IfEnd : Ans ◢ (−) ( A Ans + C ) ÷ B')], tip: 'Else 嗰句係 M = 0 嘅情況：只有一個交點。(−) 係負號掣。最後一句後面乜都唔使加，入完撳 MODE 1 返出去。' }
  ];
  function flat(S) {
    var t = [];
    S.parts.forEach(function (p) { if (p.rep) p.rep.forEach(function (l) { t.push('?', '→', l, ':'); }); else t = t.concat(p); });
    return t;
  }
  function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/ :/g, ':').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '); }
  STEPS.forEach(function (S) { S.toks = flat(S); S.code = codeOf(S.toks); S.bytes = S.toks.length; });
  var TOTAL = STEPS.reduce(function (a, S) { return a + S.bytes; }, 0);
  var STMTS = [];
  (function () {
    var cur = [];
    STEPS.forEach(function (S) { S.toks.forEach(function (k) { cur.push(k); if (k === ':' || k === '◢') { STMTS.push(codeOf(cur).trim()); cur = []; } }); });
    if (cur.length) STMTS.push(codeOf(cur).trim());
  })();

  window.SimulEngine = { run: run, parseNum: parseNum, fmt: fmt, STEPS: STEPS, STMTS: STMTS, TOTAL: TOTAL };

  if (typeof document === 'undefined') return;

  // =====================================================================
  // page
  // =====================================================================
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  var KTITLE = { '▶': '方向掣向右', '−': '減號鍵', '(−)': '負號鍵', '°′″': '度分秒鍵' };
  function kc(k) {
    return '<kbd class="kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '') + '"' + (KTITLE[k] ? ' title="' + KTITLE[k] + '"' : '') + '>' + esc(k) + '</kbd>';
  }
  function tex(el) {
    if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
  }
  function texStr(t) {
    if (!window.katex) return esc(t);
    try { return window.katex.renderToString(t, { throwOnError: false, output: 'mathml' }); } catch (e) { return esc(t); }
  }
  document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = TOTAL; });

  function grp(k) {
    return '<span class="grp"><span class="glab">' + esc(TOK[k][0].trim()) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>';
  }
  function repHTML(letters) {
    var g = grp('?') + grp('→') + '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
    var ls = letters.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('');
    return '<div class="rep"><p class="rep-note">同一組鍵撳 ' + letters.length + ' 次，字母順序係 ' + letters.join('、') + '</p><div class="keys">' + g + '</div><div class="letters">' + ls + '</div></div>';
  }
  function keysHTML(S) {
    return S.parts.map(function (p) { return p.rep ? repHTML(p.rep) : '<div class="keys">' + p.map(grp).join('') + '</div>'; }).join('');
  }

  // ---------- steps list + focus mode ----------
  var KEY = 'simul133.steps';
  var done = STEPS.map(function () { return false; });
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } }
  document.getElementById('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'].map(function (l) {
    return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>';
  }).join('');
  var linesEl = document.getElementById('lines');
  linesEl.innerHTML = STEPS.map(function (S, i) {
    return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
      '<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
      keysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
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

  var focus = document.getElementById('focus'), cur = 0, lastFocus = null;
  function renderFocus() {
    var S = STEPS[cur], before = 0;
    for (var i = 0; i < cur; i++) before += STEPS[i].bytes;
    document.getElementById('focusTitle').textContent = '第 ' + (cur + 1) + ' / ' + STEPS.length + ' 組';
    document.getElementById('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + TOTAL + ' 步';
    document.getElementById('focusBar').style.width = (100 * before / TOTAL) + '%';
    document.getElementById('focusCode').textContent = S.code;
    document.getElementById('focusKeys').innerHTML = keysHTML(S);
    document.getElementById('focusTip').innerHTML = S.tip || '';
    document.getElementById('focusPrev').disabled = cur === 0;
    document.getElementById('focusNext').textContent = cur === STEPS.length - 1 ? '入咗，完成' : '入咗，下一組';
  }
  function closeFocus() {
    focus.hidden = true; document.body.style.overflow = ''; refresh();
    var li = linesEl.querySelector('[data-i="' + cur + '"]'); if (li) li.scrollIntoView({ block: 'center' });
    if (lastFocus) lastFocus.focus();
  }
  document.getElementById('openFocus').addEventListener('click', function () {
    lastFocus = document.activeElement; cur = done.indexOf(false); if (cur < 0) cur = 0;
    focus.hidden = false; document.body.style.overflow = 'hidden'; renderFocus(); document.getElementById('focusNext').focus();
  });
  document.getElementById('closeFocus').addEventListener('click', closeFocus);
  document.getElementById('focusPrev').addEventListener('click', function () { if (cur > 0) { cur--; renderFocus(); } });
  document.getElementById('focusNext').addEventListener('click', function () {
    done[cur] = true; save();
    if (cur < STEPS.length - 1) { cur++; renderFocus(); } else { closeFocus(); document.getElementById('use').scrollIntoView(); }
  });
  document.addEventListener('keydown', function (e) {
    if (focus.hidden) return;
    if (e.key === 'Escape') closeFocus();
    else if (e.key === 'ArrowRight') document.getElementById('focusNext').click();
    else if (e.key === 'ArrowLeft') document.getElementById('focusPrev').click();
  });

  // ---------- LCD stepper ----------
  var CURVE = ['x² 係數', 'y² 係數', 'x 係數', 'y 係數', '常數'];
  function frames(res) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }], n = 0;
    res.ev.forEach(function (e) {
      if (e.t === 'in') {
        var k = n++; // the first three prompts are the line, the other five the second equation
        var what = k < 3 ? '直線 ' + 'abc'.charAt(k) : '第二條式 ' + CURVE[k - 3];
        f.push({ top: e.v + '?', bot: fmt(e.x), hint: '輸入' + what + ' = ' + fmt(e.x) + '，撳 EXE' });
      } else if (e.t === 'out') f.push({ top: '', bot: fmt(e.x), disp: true, hint: e.lab + ' = ' + fmt(e.x) + '，撳 EXE 繼續' });
      else if (e.t === 'end') f.push({ top: '', bot: fmt(e.x), hint: e.lab + ' = ' + fmt(e.x) + '（程式完）' });
      else if (e.t === 'err') f.push({ top: 'Math ERROR', bot: '', hint: 'Math ERROR：兩條式冇交點（或者直線係垂直線）' });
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

  function runList(list) { var v = list.map(parseNum); return run(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7]); }
  function numTex(x) {
    var q = nearFrac(x);
    if (q) { var a = Math.abs(q[0]); return (q[0] < 0 ? '-' : '') + (q[1] === 1 ? String(a) : '\\frac{' + a + '}{' + q[1] + '}'); }
    return fmt(x).replace('−', '-');
  }
  function ptTex(p) { return '(' + numTex(p[0]) + ',\\ ' + numTex(p[1]) + ')'; }

  // ---------- hero demo ----------
  (function () {
    var st = new Stepper(document.getElementById('heroLcd'), null);
    var cap = document.getElementById('heroCap');
    st.load(runList(['1', '-1', '1', '1', '1', '0', '0', '-25']));
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function caption() { cap.textContent = st.i === st.f.length - 1 ? '交點 (−4, −3) 同 (3, 4)' : 'x − y + 1 = 0，x² + y² = 25'; }
    if (reduce) { st.i = st.f.length - 1; st.show(); caption(); return; }
    var timer;
    function tick() { st.exe(); caption(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 850); }
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () { clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900); });
  })();

  // ---------- examples ----------
  var EXAMPLES = [
    {
      tag: '直線同圓',
      en: 'Find the coordinates of the points of intersection of the straight line $x - y + 1 = 0$ and the circle $x^2 + y^2 = 25$.',
      zh: '求直線 $x - y + 1 = 0$ 與圓 $x^2 + y^2 = 25$ 的交點坐標。',
      list: ['1', '-1', '1', '1', '1', '0', '0', '-25'],
      setup: '直線入 $1,\\ -1,\\ 1$；圓係 $x^2 + y^2 + 0x + 0y - 25 = 0$，入 $1,\\ 1,\\ 0,\\ 0,\\ -25$。',
      ans: '$(-4,\\ -3)$ 及 $(3,\\ 4)$',
      work: '計數機順序出 $-4,\\ -3,\\ 3,\\ 4$，即係 $x_1,\\ y_1,\\ x_2,\\ y_2$。'
    },
    {
      tag: '直線同拋物線',
      en: 'The straight line $L: x - y + 1 = 0$ cuts the parabola $y = x^2 - 1$ at two points $A$ and $B$. Find the coordinates of $A$ and $B$.',
      zh: '直線 $L: x - y + 1 = 0$ 與拋物線 $y = x^2 - 1$ 相交於 $A$ 及 $B$ 兩點。求 $A$ 及 $B$ 的坐標。',
      list: ['1', '-1', '1', '1', '0', '0', '-1', '-1'],
      setup: '拋物線先移項：$x^2 + 0y^2 + 0x - y - 1 = 0$，所以入 $1,\\ 0,\\ 0,\\ -1,\\ -1$。',
      ans: '$(-1,\\ 0)$ 及 $(2,\\ 3)$',
      work: '$y = px^2 + qx + r$ 一律入 $p,\\ 0,\\ q,\\ -1,\\ r$。'
    },
    {
      tag: '相切',
      en: 'Show that the straight line $3x + 4y - 25 = 0$ is a tangent to the circle $x^2 + y^2 = 25$, and find the point of contact.',
      zh: '證明直線 $3x + 4y - 25 = 0$ 是圓 $x^2 + y^2 = 25$ 的切線，並求切點。',
      list: ['3', '4', '-25', '1', '1', '0', '0', '-25'],
      setup: '直線入 $3,\\ 4,\\ -25$；圓入 $1,\\ 1,\\ 0,\\ 0,\\ -25$。',
      ans: '切點 $= (3,\\ 4)$',
      work: '兩個交點一樣，都係 $(3,\\ 4)$，即係相切。寫法上仍然要代入計 $\\Delta = 0$，計數機用嚟對答案。'
    },
    {
      tag: '冇交點',
      en: 'Determine whether the straight line $y = 6$ meets the circle $x^2 + y^2 = 25$.',
      zh: '判斷直線 $y = 6$ 是否與圓 $x^2 + y^2 = 25$ 相交。',
      list: ['0', '1', '-6', '1', '1', '0', '0', '-25'],
      setup: '$y = 6$ 即係 $0x + y - 6 = 0$，入 $0,\\ 1,\\ -6$；圓入 $1,\\ 1,\\ 0,\\ 0,\\ -25$。',
      ans: '唔相交。',
      work: '計數機出 Math ERROR，因為代入之後 $\\Delta < 0$。'
    },
    {
      tag: '兩條直線',
      en: 'Solve the simultaneous equations $2x + 3y - 7 = 0$ and $x - y - 1 = 0$.',
      zh: '解聯立方程 $2x + 3y - 7 = 0$ 及 $x - y - 1 = 0$。',
      list: ['2', '3', '-7', '0', '0', '1', '-1', '-1'],
      setup: '第二條都係直線：$x^2$、$y^2$ 位入 $0$，即係入 $0,\\ 0,\\ 1,\\ -1,\\ -1$。',
      ans: '$x = 2,\\ y = 1$',
      work: '程式見到 $x^2$、$y^2$ 都係 0，就自動當兩條直線計，只出一組 $x,\\ y$。'
    }
  ];
  var exlist = document.getElementById('exlist');
  exlist.innerHTML = EXAMPLES.map(function (ex, i) {
    return '<article class="ex" data-i="' + i + '"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
      '<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
      '<div class="ex-btns"><button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
      '<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
      '<div class="ex-panel" id="exin' + i + '" hidden><p>' + ex.setup + '</p>' +
      '<div class="device ex-device"><div class="lcd"><div class="lcd-ind"><span data-ind="disp">Disp</span></div><div class="lcd-top"></div><div class="lcd-bot"></div></div>' +
      '<div class="device-keys"><button class="kc kc-exe big" type="button" data-act="exe">EXE</button><button class="kc big" type="button" data-act="restart">由頭再嚟</button></div></div>' +
      '<p class="note step-hint" aria-live="polite"></p></div>' +
      '<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><p class="work">' + ex.work + '</p></div></div></article>';
  }).join('');
  exlist.querySelectorAll('.ex').forEach(function (art, i) {
    var st = new Stepper(art.querySelector('.lcd'), art.querySelector('.step-hint'));
    st.load(runList(EXAMPLES[i].list));
    art.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p) {
        var panel = document.getElementById(b.getAttribute('aria-controls'));
        var open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
      } else if (b.dataset.act === 'exe') st.exe(); else if (b.dataset.act === 'restart') st.restart();
    });
  });

  // ---------- try it ----------
  var VALS = ['1', '2', '-5', '1', '0', '-2', '-1', '1'];
  var HEADS = ['a', 'b', 'c', 'x²', 'y²', 'x', 'y', '常數'];
  var gridEl = document.getElementById('grid'), tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  function cell(i) {
    return '<label class="cell"><span class="gh">' + HEADS[i] + '</span><input id="g' + i + '" data-i="' + i + '" value="' + esc(VALS[i]) + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + (i < 3 ? '直線 ' : '第二條式 ') + HEADS[i] + '"></label>';
  }
  gridEl.innerHTML = '<p class="grow-lab">直線 $ax + by + c = 0$</p><div class="grow g3">' + [0, 1, 2].map(cell).join('') + '</div>' +
    '<p class="grow-lab">第二條式 $a_2x^2 + b_2y^2 + c_2x + dy + e = 0$</p><div class="grow g5">' + [3, 4, 5, 6, 7].map(cell).join('') + '</div>';
  tex(gridEl);
  function computeTry() {
    var bad = false, v = [];
    gridEl.querySelectorAll('input').forEach(function (el) {
      VALS[+el.dataset.i] = el.value;
      var ok = true;
      try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
    if (v[1] === 0) { tryRes.innerHTML = '<p class="err-msg">直線嘅 $b$ 唔可以係 0（垂直線）。方法見「出事點算」。</p>'; tex(tryRes); return; }
    var res = run(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7]);
    tryStep.load(res);
    if (res.err) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：兩條式冇實數交點。</p></div>'; return; }
    var h = '<div class="res-big"><p>' + (res.pts.length === 1 ? '交點：' : '兩個交點：') + res.pts.map(function (p) { return texStr(ptTex(p)); }).join('，') + '</p>' +
      (res.pts.length === 2 && Math.abs(res.pts[0][0] - res.pts[1][0]) < 1e-9 && Math.abs(res.pts[0][1] - res.pts[1][1]) < 1e-9 ? '<p class="note">兩點一樣：直線同曲線相切。</p>' : '') + '</div>' +
      '<div class="scroll"><table class="io"><thead><tr><th>次序</th><th>計數機出</th><th>意思</th></tr></thead><tbody>' +
      res.ev.filter(function (e) { return e.t === 'out' || e.t === 'end'; }).map(function (e, k) { return '<tr><td>' + (k + 1) + '</td><td class="num">' + esc(fmt(e.x)) + '</td><td>' + e.lab + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
    tryRes.innerHTML = h;
  }
  gridEl.addEventListener('input', computeTry);
  document.getElementById('try').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'exe') tryStep.exe(); else tryStep.restart();
  });
  computeTry();


  // ---------- tabs ----------
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.tabs a'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) tabLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section').forEach(function (s) { io.observe(s); });
  }
  tex(document.body);
})();

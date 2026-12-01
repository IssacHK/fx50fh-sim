(function () {
  'use strict';
  function parseNum(src) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/┘|⌟/g, '/');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
    var p = s.split('/'), v = parseFloat(p[0]);
    if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
    return v;
  }
  function run(x0, y0, D, E, F) {
    var ev = [{ t: 'in', v: 'X', s: cx(x0, y0) }, { t: 'in', v: 'D', s: cx(D, E) }, { t: 'in', v: 'M', s: fmt(F) }];
    function err(msg) { ev.push({ t: 'err', msg: msg }); return { ev: ev, err: msg }; }
    var a = x0 + D / 2, b = y0 + E / 2, B = a * a + b * b, C = B - (D * D + E * E) / 4 + F;
    if (B - C < 0) return err('唔係圓');
    if (C <= 1e-12 * Math.max(1, B)) return err('點喺圓上面或者入面');
    var s = Math.sqrt(C * (B - C)), ms = [], bad = false;
    [[-C, s], [C, s]].forEach(function (w) {
      var re = a * w[0] - b * w[1], im = a * w[1] + b * w[0];  // A(Y−C), or −A(Y+C) (same tan)
      if (Math.abs(re) < 1e-9 * Math.hypot(re, im)) { ms.push(null); return; }
      ms.push(im / re);
    });
    for (var i = 0; i < 2; i++) {
      if (ms[i] === null) { bad = true; ev.push({ t: 'err', msg: '垂直切線 x = x₀' }); break; }
      ev.push({ t: i ? 'end' : 'out', x: ms[i], lab: 'm' + (i + 1) });
    }
    return { ev: ev, ms: ms, err: bad ? 'v' : null };
  }
  function minus(s) { return s.replace(/-/g, '−'); }
  function fmt(x) {
    if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0;
    var s = String(Number(x.toPrecision(10))), m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
    if (!m && x && (Math.abs(x) < 0.01 || Math.abs(x) >= 1e10)) m = /^(-?[\d.]+)e([+-]\d+)$/.exec(Number(x.toPrecision(10)).toExponential());
    if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
    return minus(s);
  }
  function cx(re, im) {
    var r = fmt(re), i = fmt(im);
    if (i === '0') return r;
    var a = i.replace('−', '');
    return (r === '0' ? '' : r) + (i.charAt(0) === '−' ? '−' : r === '0' ? '' : '+') + (a === '1' ? '' : a) + 'i';
  }
  function nearFrac(x) {
    for (var d = 1; d <= 60; d++) {
      var n = Math.round(x * d);
      if (Math.abs(x - n / d) < 1e-9 * Math.max(1, Math.abs(x))) return [n, d];
    }
    return null;
  }

  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    A: ['A', ['ALPHA', '(−)']], B: ['B', ['ALPHA', '°′″']], C: ['C', ['ALPHA', 'hyp']], D: ['D', ['ALPHA', 'sin']],
    X: ['X', ['ALPHA', ')']], Y: ['Y', ['ALPHA', ',']], M: ['M', ['ALPHA', 'M+']],
    '+': ['+', ['+']], '−': ['−', ['−']], '(−)': ['−', ['(−)']], '÷': ['÷', ['÷']],
    '(': ['(', ['(']], ')': [')', [')']], '²': ['²', ['x²']], '√(': ['√(', ['√']],
    i: ['i', ['ENG']], 'Abs(': ['Abs(', ['SHIFT', ')']], 'arg(': ['arg(', ['SHIFT', '(']], 'tan(': ['tan(', ['tan']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };
  var STEPS = [
    ['? → X :', '呢句問 P，入 x₀ + y₀i。'],
    ['? → D :', '呢句問 D + Ei。'],
    ['? → M :', '呢句問 F。'],
    ['X + D ÷ 2 → A :', 'A = P − 圓心。'],
    ['Abs( A ) ² → B :', 'Abs( 係 SHIFT )，自帶開括號，要自己撳 )。'],
    ['B − Abs( D ) ² ÷ 4 + M → C :', 'C = B − r² = 切線長嘅平方。全部 − 都係減號。'],
    ['i √( C ( B − C → Y :', 'i 係 ENG。√( 自帶開括號，→ 前面唔使閂括號。'],
    ['tan( arg( A ( Y − C ◢', 'arg( 係 SHIFT (。◢ 前面唔使閂括號，出 m₁。'],
    ['tan( arg( (−) A ( Y + C', '開頭嗰個負號用 (−) 掣。最後一句唔使加 :，入完撳 MODE 1 返出去。']
  ].map(function (r) {
    var t = r[0].split(' ');
    return { toks: t, code: t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '), bytes: t.length, tip: r[1] };
  });
  var TOTAL = STEPS.reduce(function (a, S) { return a + S.bytes; }, 0);
  window.TanEngine = { run: run, parseNum: parseNum, fmt: fmt, cx: cx, TOTAL: TOTAL, STEPS: STEPS };
  if (typeof document === 'undefined') return;

  var KC = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function kc(k) { return '<kbd class="kc' + (KC[k] ? ' ' + KC[k] : '') + '">' + esc(k) + '</kbd>'; }
  function tex(el) {
    if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
  }
  function texStr(t) {
    if (!window.katex) return esc(t);
    try { return window.katex.renderToString(t, { throwOnError: false, output: 'mathml' }); } catch (e) { return esc(t); }
  }
  function numTex(x) {
    if (Math.abs(x) < 1e-11) x = 0;
    var q = nearFrac(x);
    if (q) { var a = Math.abs(q[0]); return (q[0] < 0 ? '-' : '') + (q[1] === 1 ? String(a) : '\\frac{' + a + '}{' + q[1] + '}'); }
    return fmt(x).replace('−', '-');
  }
  function grp(k) { return '<span class="grp"><span class="glab">' + esc(TOK[k][0]) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>'; }
  document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = TOTAL; });
  document.getElementById('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'].map(function (l) {
    return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>';
  }).join('');

  var linesEl = document.getElementById('lines'), done = STEPS.map(function () { return false; });
  try { var sv = JSON.parse(localStorage.getItem('tangent.steps') || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
  function save() { try { localStorage.setItem('tangent.steps', JSON.stringify(done)); } catch (e) { } }
  linesEl.innerHTML = STEPS.map(function (S, i) {
    return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 句入咗"><span></span></label>' +
      '<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
      '<div class="keys">' + S.toks.map(grp).join('') + '</div><p class="tip">' + esc(S.tip) + '</p></div></li>';
  }).join('');
  document.getElementById('fullListing').textContent = STEPS.map(function (S) { return S.code.replace(/ ?$/, ''); }).join('\n');
  function refresh() {
    var n = 0, b = 0;
    STEPS.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
    linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
    document.getElementById('progBar').style.width = (100 * b / TOTAL) + '%';
    document.getElementById('progText').textContent = n === STEPS.length ? '全部入晒，共 ' + TOTAL + ' 步。' : n + ' / ' + STEPS.length + ' 句，' + b + ' / ' + TOTAL + ' 步';
  }
  linesEl.addEventListener('change', function (e) { var li = e.target.closest('.line'); if (!li) return; done[+li.dataset.i] = e.target.checked; save(); refresh(); });
  linesEl.addEventListener('click', function (e) {
    if (e.target.closest('.tick')) return;
    var li = e.target.closest('.line'); if (!li) return;
    done[+li.dataset.i] = !done[+li.dataset.i]; save(); refresh();
  });
  document.getElementById('resetProg').addEventListener('click', function () { done = STEPS.map(function () { return false; }); save(); refresh(); });
  refresh();

  var PR = { X: ['X?', '輸入 P，即 x₀ + y₀i（i 係 ENG）'], D: ['D?', '輸入 D + Ei'], M: ['M?', '輸入 F'] };
  function frames(res) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
    res.ev.forEach(function (e) {
      if (e.t === 'in') f.push({ top: PR[e.v][0], bot: e.s, hint: PR[e.v][1] + ' = ' + e.s + '，撳 EXE' });
      else if (e.t === 'err') f.push({ top: 'Math ERROR', bot: '', hint: 'Math ERROR：' + e.msg });
      else f.push({ top: '', bot: fmt(e.x), disp: e.t === 'out', hint: e.lab + ' = ' + fmt(e.x) + (e.t === 'end' ? '（程式完）' : '，撳 EXE 繼續') });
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
    var st = new Stepper(document.getElementById('heroLcd'), null);
    st.load(run(7, 1, 0, 0, -25));
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { st.i = st.f.length - 1; st.show(); return; }
    var timer;
    function tick() { st.exe(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 900); }
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () { clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900); });
  })();

  var EXAMPLES = [
    {
      tag: '圓 x² + y² = 25', a: [7, 1, 0, 0, -25],
      en: 'Find the equations of the two tangents to the circle $x^2 + y^2 = 25$ drawn from the point $P(7,\\ 1)$.',
      zh: '求由點 $P(7,\\ 1)$ 向圓 $x^2 + y^2 = 25$ 所作兩條切線的方程。',
      setup: '$X?$ 入 $7 + i$，$D?$ 入 $0$（冇 $x$、$y$ 項），$M?$ 入 $-25$。',
      ans: '$4x - 3y - 25 = 0$ 或 $3x + 4y - 25 = 0$',
      work: '設切線 $y - 1 = m(x - 7)$，即 $mx - y + 1 - 7m = 0$。圓心 $(0,\\ 0)$ 到切線嘅距離 $= 5$：$\\dfrac{|1 - 7m|}{\\sqrt{m^2 + 1}} = 5$，$12m^2 - 7m - 12 = 0$，$(3m - 4)(4m + 3) = 0$，$m = \\tfrac{4}{3}$ 或 $-\\tfrac{3}{4}$。程式出 $-0.75$ 同 $1.333333333$，對得上。'
    },
    {
      tag: '圓心唔喺原點', a: [-6, 3, -2, -4, -20],
      en: 'Find the equations of the two tangents to the circle $x^2 + y^2 - 2x - 4y - 20 = 0$ drawn from the point $P(-6,\\ 3)$.',
      zh: '求由點 $P(-6,\\ 3)$ 向圓 $x^2 + y^2 - 2x - 4y - 20 = 0$ 所作兩條切線的方程。',
      setup: '$X?$ 入 $-6 + 3i$（開頭用 (−) 掣）；$D?$ 入 $-2 - 4i$，即 $D = -2$、$E = -4$ 合埋；$M?$ 入 $-20$。',
      ans: '$3x - 4y + 30 = 0$ 或 $4x + 3y + 15 = 0$',
      work: '圓心 $(1,\\ 2)$，$r = 5$。切線 $y - 3 = m(x + 6)$，即 $mx - y + 3 + 6m = 0$，距離 $\\dfrac{|m - 2 + 3 + 6m|}{\\sqrt{m^2 + 1}} = \\dfrac{|7m + 1|}{\\sqrt{m^2 + 1}} = 5$，$24m^2 + 14m - 24 = 0$，$m = \\tfrac{3}{4}$ 或 $-\\tfrac{4}{3}$。'
    }
  ];
  var exlist = document.getElementById('exlist'), exSt = [];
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
    exSt[i] = new Stepper(art.querySelector('.lcd'), art.querySelector('.step-hint'));
    exSt[i].load(run.apply(null, EXAMPLES[i].a));
    art.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p) {
        var panel = document.getElementById(b.getAttribute('aria-controls')), open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
      } else if (b.dataset.act === 'exe') exSt[i].exe(); else if (b.dataset.act === 'restart') exSt[i].restart();
    });
  });

  var VALS = ['7', '1', '0', '0', '-25'], LAB = ['x₀', 'y₀', 'D', 'E', 'F'];
  var gridEl = document.getElementById('grid'), tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  gridEl.innerHTML = VALS.map(function (v, i) {
    return '<label class="cell"><span class="gh">' + LAB[i] + '</span><input data-i="' + i + '" value="' + v + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + LAB[i] + '"></label>';
  }).join('');
  function eqn(m, x0, y0) {
    return 'y ' + (y0 < 0 ? '+ ' : '- ') + numTex(Math.abs(y0)) + ' = ' + numTex(m) + '(x ' + (x0 < 0 ? '+ ' : '- ') + numTex(Math.abs(x0)) + ')';
  }
  function computeTry() {
    var bad = false, v = [];
    gridEl.querySelectorAll('input').forEach(function (el) {
      var ok = true;
      try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
    var res = run(v[0], v[1], v[2], v[3], v[4]);
    tryStep.load(res);
    if (!res.ms) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：點喺圓上面或者入面，冇兩條切線；或者根本唔係一個圓。</p></div>'; return; }
    var rows = res.ms.map(function (m, i) {
      return '<tr><td>' + texStr('m_' + (i + 1)) + '</td><td>' + (m === null ? '<b>Math ERROR</b>' : texStr(numTex(m))) + '</td><td>' +
        texStr(m === null ? 'x = ' + numTex(v[0]) : eqn(m, v[0], v[1])) + '</td></tr>';
    }).join('');
    tryRes.innerHTML = '<div class="scroll"><table class="io"><thead><tr><th>斜率</th><th>程式出</th><th>切線</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (res.err ? '<p class="note">其中一條切線係垂直線 $x = x_0$，所以呢個輸出出 Math ERROR，另一個照出。</p>' : '');
    tex(tryRes);
  }
  gridEl.addEventListener('input', computeTry);
  document.getElementById('try').addEventListener('click', function (e) {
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

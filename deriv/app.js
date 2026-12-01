(function () {
  'use strict';
  function parseNum(src) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/┘|⌟/g, '/');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
    var p = s.split('/'), v = parseFloat(p[0]);
    if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
    return v;
  }
  // The program, evaluated in the same order as the calculator: inputs M, A, B, C, D, X, Y, then four outputs (x^3, x^2, x, constant).
  function run(M, A, B, C, D, X, Y) {
    var ev = [['M', M], ['A', A], ['B', B], ['C', C], ['D', D], ['X', X], ['Y', Y]].map(function (p) { return { t: 'in', v: p[0], s: fmt(p[1]) }; });
    var c = [A * D * (2 - 2 * M),
      B * D - 2 * B * D * M - A * X * (M - 2),
      2 * A * Y + B * X - M * (B * X + 2 * C * D),
      B * Y - M * C * X];
    if (c.some(function (x) { return !isFinite(x) || Math.abs(x) >= 1e100; })) { ev.push({ t: 'err', msg: '數太大' }); return { ev: ev, err: '數太大' }; }
    var lab = ['x³', 'x²', 'x', '常數'];
    c.forEach(function (x, i) { ev.push({ t: i < 3 ? 'out' : 'end', x: x, lab: '分子 ' + lab[i] + ' 係數' }); });
    return { ev: ev, c: c, err: null };
  }
  function minus(s) { return s.replace(/-/g, '−'); }
  function fmt(x) {
    if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0;
    var s = String(Number(x.toPrecision(10))), m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
    if (!m && x && (Math.abs(x) < 0.01 || Math.abs(x) >= 1e10)) m = /^(-?[\d.]+)e([+-]\d+)$/.exec(Number(x.toPrecision(10)).toExponential());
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

  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    A: ['A', ['ALPHA', '(−)']], B: ['B', ['ALPHA', '°′″']], C: ['C', ['ALPHA', 'hyp']], D: ['D', ['ALPHA', 'sin']],
    X: ['X', ['ALPHA', ')']], Y: ['Y', ['ALPHA', ',']], M: ['M', ['ALPHA', 'M+']],
    '+': ['+', ['+']], '−': ['−', ['−']], '(': ['(', ['(']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };
  var STEPS = [
    ['? → M :', '呢句問 M，即分母 g 嘅指數。'],
    ['? → A : ? → B : ? → C :', '呢三句問 f = Ax² + Bx + C 嘅 A、B、C。'],
    ['? → D : ? → X : ? → Y :', '呢三句問 g = Dx² + Xx + Y 嘅 D、X、Y。留意 g 嘅 x 項係 X，唔係 B。'],
    ['A D ( 2 − 2 M ◢', 'x³ 係數 = 2AD(1 − M)。(2 − 2M 後面唔使 )，◢ 會自動閂括號。A D 之間冇乘號。'],
    ['B D − 2 B D M − A X ( M − 2 ◢', 'x² 係數。全部 − 都係減號。'],
    ['2 A Y + B X − M ( B X + 2 C D ◢', 'x 係數。有括號嘅因式放最尾，所以 ◢ 前面唔使 )。'],
    ['B Y − M C X', '常數項。最後一句唔使加 ◢，程式完咗會自動顯示。入完撳 MODE 1 返出去。']
  ].map(function (r) {
    var t = r[0].split(' ');
    return { toks: t, code: t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '), bytes: t.length, tip: r[1] };
  });
  var TOTAL = STEPS.reduce(function (a, S) { return a + S.bytes; }, 0);
  var PROGRAM = '?→M:?→A:?→B:?→C:?→D:?→X:?→Y:AD(2−2M◢BD−2BDM−AX(M−2◢2AY+BX−M(BX+2CD◢BY−MCX';
  window.DerivEngine = { run: run, parseNum: parseNum, fmt: fmt, TOTAL: TOTAL, STEPS: STEPS, PROGRAM: PROGRAM };
  if (typeof document === 'undefined') return;

  var KC = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function kc(k) { return '<kbd class="kc' + (KC[k] ? ' ' + KC[k] : '') + '">' + esc(k) + '</kbd>'; }
  function tex(el) {
    if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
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
  // polynomial in x from coefficients (highest power first), as TeX
  function polyTex(co) {
    var n = co.length - 1, out = '';
    co.forEach(function (c, i) {
      if (Math.abs(c) < 1e-11) return;
      var p = n - i, a = Math.abs(c), s = c < 0 ? '-' : '+';
      var body = p > 0 && Math.abs(a - 1) < 1e-11 ? '' : numTex(a);
      var xp = p === 0 ? '' : p === 1 ? 'x' : 'x^{' + p + '}';
      out += (out ? ' ' + s + ' ' : (s === '-' ? '-' : '')) + body + xp;
    });
    return out || '0';
  }
  function grp(k) { return '<span class="grp"><span class="glab">' + esc(TOK[k][0]) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>'; }
  document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = TOTAL; });
  document.getElementById('keymap').innerHTML = ['M', 'A', 'B', 'C', 'D', 'X', 'Y'].map(function (l) {
    return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>';
  }).join('');

  var linesEl = document.getElementById('lines'), done = STEPS.map(function () { return false; });
  try { var sv = JSON.parse(localStorage.getItem('deriv.steps') || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
  function save() { try { localStorage.setItem('deriv.steps', JSON.stringify(done)); } catch (e) { } }
  linesEl.innerHTML = STEPS.map(function (S, i) {
    return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
      '<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
      '<div class="keys">' + S.toks.map(grp).join('') + '</div><p class="tip">' + esc(S.tip) + '</p></div></li>';
  }).join('');
  document.getElementById('fullListing').textContent = STEPS.map(function (S) { return S.code.replace(/ ?$/, ''); }).join('\n');
  function refresh() {
    var n = 0, b = 0;
    STEPS.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
    linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
    document.getElementById('progBar').style.width = (100 * b / TOTAL) + '%';
    document.getElementById('progText').textContent = n === STEPS.length ? '全部入晒，共 ' + TOTAL + ' 步。' : n + ' / ' + STEPS.length + ' 組，' + b + ' / ' + TOTAL + ' 步';
  }
  linesEl.addEventListener('change', function (e) { var li = e.target.closest('.line'); if (!li) return; done[+li.dataset.i] = e.target.checked; save(); refresh(); });
  linesEl.addEventListener('click', function (e) {
    if (e.target.closest('.tick')) return;
    var li = e.target.closest('.line'); if (!li) return;
    done[+li.dataset.i] = !done[+li.dataset.i]; save(); refresh();
  });
  document.getElementById('resetProg').addEventListener('click', function () { done = STEPS.map(function () { return false; }); save(); refresh(); });
  refresh();

  var PR = { M: ['M?', '輸入指數 M'], A: ['A?', '輸入 f 嘅 x² 係數 A'], B: ['B?', '輸入 f 嘅 x 係數 B'], C: ['C?', '輸入 f 嘅常數 C'],
    D: ['D?', '輸入 g 嘅 x² 係數 D'], X: ['X?', '輸入 g 嘅 x 係數 X'], Y: ['Y?', '輸入 g 嘅常數 Y'] };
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
    st.load(run(1, 1, 0, 1, 0, 1, -2));
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { st.i = st.f.length - 1; st.show(); return; }
    var timer;
    function tick() { st.exe(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 900); }
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () { clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900); });
  })();

  var EXAMPLES = [
    {
      tag: '商（M = 1）', a: [1, 1, 0, 1, 0, 1, -2], ins: ['1', '1', '0', '1', '0', '1', '-2'],
      en: 'Differentiate $\\dfrac{x^2 + 1}{x - 2}$ with respect to $x$.',
      zh: '將 $\\dfrac{x^2 + 1}{x - 2}$ 對 $x$ 微分。',
      setup: '商，$M = 1$。$f = x^2 + 1$：$A = 1$、$B = 0$、$C = 1$。$g = x - 2$：$D = 0$、$X = 1$、$Y = -2$。依次入 $1,\\ 1,\\ 0,\\ 1,\\ 0,\\ 1,\\ -2$。',
      ans: '$\\dfrac{dy}{dx} = \\dfrac{x^2 - 4x - 1}{(x - 2)^2}$',
      work: '程式出 $0,\\ 1,\\ -4,\\ -1$，即分子 $0x^3 + x^2 - 4x - 1$，分母 $g^{M+1} = (x - 2)^2$。手算：$\\dfrac{2x(x - 2) - (x^2 + 1)(1)}{(x - 2)^2} = \\dfrac{x^2 - 4x - 1}{(x - 2)^2}$，對得上。再用呢個式問 $x = 3$ 嘅斜率：$\\dfrac{9 - 12 - 1}{1^2} = -4$。'
    },
    {
      tag: '積（M = −1）', a: [-1, 1, 0, 1, 0, 1, -2], ins: ['-1', '1', '0', '1', '0', '1', '-2'],
      en: 'Find $\\dfrac{d}{dx}\\big[(x^2 + 1)(x - 2)\\big]$.',
      zh: '求 $\\dfrac{d}{dx}\\big[(x^2 + 1)(x - 2)\\big]$。',
      setup: '積，$M = -1$（用 (−) 掣）。$f$、$g$ 同例 1 一樣，依次入 $-1,\\ 1,\\ 0,\\ 1,\\ 0,\\ 1,\\ -2$。',
      ans: '$\\dfrac{dy}{dx} = 3x^2 - 4x + 1$',
      work: '程式出 $0,\\ 3,\\ -4,\\ 1$。分母 $g^{M+1} = g^0 = 1$，所以分子就係導數。手算：$2x(x - 2) + (x^2 + 1)(1) = 3x^2 - 4x + 1$，對得上。'
    },
    {
      tag: '根式（M = ½）', a: [0.5, 0, 1, 0, 1, 0, 1], ins: ['0.5', '0', '1', '0', '1', '0', '1'],
      en: 'Differentiate $\\dfrac{x}{\\sqrt{x^2 + 1}}$ with respect to $x$.',
      zh: '將 $\\dfrac{x}{\\sqrt{x^2 + 1}}$ 對 $x$ 微分。',
      setup: '$\\dfrac{f}{\\sqrt{g}}$，$M = \\tfrac{1}{2}$（入 <code>0.5</code> 或者 <code>1÷2</code>）。$f = x$：$A = 0$、$B = 1$、$C = 0$。$g = x^2 + 1$：$D = 1$、$X = 0$、$Y = 1$。依次入 $0.5,\\ 0,\\ 1,\\ 0,\\ 1,\\ 0,\\ 1$。',
      ans: '$\\dfrac{dy}{dx} = \\dfrac{1}{(x^2 + 1)^{3/2}}$',
      work: '程式出 $0,\\ 0,\\ 0,\\ 1$，即分子 $= 1$，分母 $g^{M+1} = (x^2 + 1)^{3/2}$。手算：<br>$\\dfrac{d}{dx}\\, x(x^2 + 1)^{-1/2} = (x^2 + 1)^{-1/2} - x^2(x^2 + 1)^{-3/2}$<br>$= \\dfrac{(x^2 + 1) - x^2}{(x^2 + 1)^{3/2}} = \\dfrac{1}{(x^2 + 1)^{3/2}}$<br>對得上。'
    }
  ];
  var LAB = ['M', 'A', 'B', 'C', 'D', 'X', 'Y'];
  function valKeys(str) { return str.split('').map(function (ch) { return kc(ch === '-' ? '(−)' : ch); }).join(''); }
  function keyTable(res, ins) {
    var rows = [['<kbd class="kc kc-prog">Prog</kbd> 再撳放程式嗰個位', res.ev[0] ? PR.M[0] : '']];
    var outs = res.ev.filter(function (e) { return e.t !== 'in'; });
    ins.forEach(function (v, i) {
      var scr;
      if (i < 6) scr = PR[LAB[i + 1]][0];
      else scr = outs[0] ? fmt(outs[0].x) + '（右上角 Disp，分子 x³ 係數）' : 'Math ERROR';
      rows.push([valKeys(v) + kc('EXE'), esc(scr)]);
    });
    var names = ['x³', 'x²', 'x', '常數'];
    outs.slice(1).forEach(function (e, j) {
      rows.push([kc('EXE'), esc(fmt(e.x)) + (e.t === 'end' ? '（程式完，分子' + names[j + 1] + '係數）' : '（Disp，分子 ' + names[j + 1] + ' 係數）')]);
    });
    return '<div class="scroll"><table class="order"><thead><tr><th>你撳</th><th>螢幕顯示</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  var exlist = document.getElementById('exlist'), exSt = [];
  exlist.innerHTML = EXAMPLES.map(function (ex, i) {
    return '<article class="ex" data-i="' + i + '"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
      '<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
      '<div class="ex-btns"><button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
      '<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
      '<div class="ex-panel" id="exin' + i + '" hidden><p>' + ex.setup + '</p>' + keyTable(run.apply(null, ex.a), ex.ins) +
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

  var VALS = ['1', '1', '0', '1', '0', '1', '-2'];
  var tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  function cells(ids) {
    return ids.map(function (i) {
      return '<label class="cell"><span class="gh">' + LAB[i] + '</span><input data-i="' + i + '" value="' + VALS[i] + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + LAB[i] + '"></label>';
    }).join('');
  }
  document.getElementById('gridM').innerHTML = cells([0]);
  document.getElementById('gridF').innerHTML = cells([1, 2, 3]);
  document.getElementById('gridG').innerHTML = cells([4, 5, 6]);
  var inputs = Array.prototype.slice.call(document.querySelectorAll('#try input'));
  function computeTry() {
    var bad = false, v = [];
    inputs.forEach(function (el) {
      var ok = true;
      try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
    var res = run.apply(null, v);
    tryStep.load(res);
    if (!res.c) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：數太大。</p></div>'; return; }
    var labs = ['x^3', 'x^2', 'x', '1'];
    var rows = res.c.map(function (c, i) {
      return '<tr><td>' + texStr(labs[i]) + '</td><td>' + texStr(numTex(c)) + '</td></tr>';
    }).join('');
    var M = v[0], e = M + 1, g = polyTex(v.slice(4)), N = polyTex(res.c), f = polyTex(v.slice(1, 4));
    var gp = '\\left(' + g + '\\right)';
    var expTex = Math.abs(e) < 1e-11 ? null : numTex(e);
    var out;
    if (Math.abs(v[4]) + Math.abs(v[5]) + Math.abs(v[6]) < 1e-11) out = '<p class="note">$g = 0$，式子冇意義。</p>';
    else if (e === 0 || expTex === null) out = '<div class="big-eq">' + texStr('\\dfrac{d}{dx}\\left[(' + f + ')\\,' + gp + '^{' + numTex(-M) + '}\\right] = ' + N) + '</div>';
    else if (e < 0) out = '<div class="big-eq">' + texStr('\\dfrac{d}{dx}\\left[(' + f + ')\\,' + gp + '^{' + numTex(-M) + '}\\right] = \\left(' + N + '\\right)' + gp + (e === -1 ? '' : '^{' + numTex(-e) + '}')) + '</div>';
    else out = '<div class="big-eq">' + texStr('\\dfrac{d}{dx}\\dfrac{' + f + '}{' + gp + '^{' + numTex(M) + '}} = \\dfrac{' + N + '}{' + gp + (Math.abs(e - 1) < 1e-11 ? '' : '^{' + expTex + '}') + '}') + '</div>';
    tryRes.innerHTML = '<div class="scroll"><table class="io"><thead><tr><th>分子項</th><th>程式出</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + out;
    tex(tryRes);
  }
  document.getElementById('try').addEventListener('input', computeTry);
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

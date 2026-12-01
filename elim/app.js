(function () {
  'use strict';

  // ---------- complex numbers ----------
  function Cx(re, im) { return { re: re, im: im || 0 }; }
  function add(a, b) { return Cx(a.re + b.re, a.im + b.im); }
  function sub(a, b) { return Cx(a.re - b.re, a.im - b.im); }
  function mul(a, b) { return Cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function div(a, b) {
    var d = b.re * b.re + b.im * b.im;
    if (d === 0) throw new Error('div0');
    return Cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function powi(a, n) { var r = Cx(1); for (var i = 0; i < n; i++) r = mul(r, a); return r; }

  // ---------- entry parser: numbers, k (or a), b, i, + − × ÷ ^ ( ), implicit × ----------
  function parseEntry(src, K, B) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
      .replace(/²/g, '^2').replace(/³/g, '^3');
    if (!s) throw new Error('empty');
    var p = 0;
    function peek() { return s.charAt(p); }
    function expr() {
      var v = term();
      while (peek() === '+' || peek() === '-') { var o = s.charAt(p++); var t = term(); v = o === '+' ? add(v, t) : sub(v, t); }
      return v;
    }
    function term() {
      var v = power();
      for (;;) {
        var c = peek();
        if (c === '*' || c === '/') { p++; var t = power(); v = c === '*' ? mul(v, t) : div(v, t); }
        else if (/[0-9.kabi(]/.test(c) && c !== '') v = mul(v, power());
        else return v;
      }
    }
    function power() {
      var v = unary();
      if (peek() === '^') {
        p++;
        var m = /^\d+/.exec(s.slice(p));
        if (!m) throw new Error('pow');
        p += m[0].length;
        v = powi(v, parseInt(m[0], 10));
      }
      return v;
    }
    function unary() {
      if (peek() === '-') { p++; return sub(Cx(0), unary()); }
      if (peek() === '+') { p++; return unary(); }
      return primary();
    }
    function primary() {
      var c = peek();
      var m = /^\d*\.?\d+/.exec(s.slice(p));
      if (m) { p += m[0].length; return Cx(parseFloat(m[0])); }
      if (c === 'k' || c === 'a') { p++; return Cx(K); }
      if (c === 'b') { p++; return B; }
      if (c === 'i') { p++; return Cx(0, 1); }
      if (c === '(') { p++; var v = expr(); if (peek() !== ')') throw new Error('paren'); p++; return v; }
      throw new Error('bad');
    }
    var v = expr();
    if (p !== s.length) throw new Error('trailing');
    return v;
  }

  // ---------- the two programs, statement by statement ----------
  // elim: vals = [b1,c1,d1, a2,b2,c2,d2, a3,b3,c3,d3]   (row 1 starts with 1)
  // det : vals = [a1,a2,a3, b1,b2,b3, c1,c2,c3]
  function run(prog, vals) {
    var ev = [], k = 0, A, B, C, D, X, Y, M, Ans;
    function inp(name) { var x = vals[k++]; ev.push({ t: 'in', v: name, x: x, n: k - 1 }); return x; }
    function out(x, lab) { ev.push({ t: 'out', x: x, lab: lab }); return x; }
    if (prog === 'det') {
      A = inp('A'); B = inp('B'); C = inp('C'); D = inp('D'); X = inp('X'); Y = inp('Y');
      var c1 = out(sub(mul(B, Y), mul(X, C)), 'a × b 嘅第 1 個分量');
      var c2 = out(sub(mul(C, D), mul(A, Y)), 'a × b 嘅第 2 個分量');
      var c3 = out(sub(mul(A, X), mul(B, D)), 'a × b 嘅第 3 個分量');
      M = inp('M'); Ans = sub(mul(mul(B, Y), M), mul(mul(M, X), C));
      M = inp('M'); Ans = sub(add(Ans, mul(mul(D, M), C)), mul(mul(M, Y), A));
      M = inp('M'); Ans = sub(add(Ans, mul(mul(A, X), M)), mul(mul(M, D), B));
      ev.push({ t: 'end', x: Ans, lab: '行列式 = c · (a × b)' });
      return { ev: ev, det: Ans, cross: [c1, c2, c3] };
    }
    B = inp('B'); C = inp('C'); D = inp('D');
    X = inp('X'); Y = inp('Y'); Y = out(sub(Y, mul(X, B)), '第 2 行新 y 係數');
    M = inp('M'); M = out(sub(M, mul(X, C)), '第 2 行新 z 係數');
    A = inp('A'); A = out(sub(A, mul(X, D)), '第 2 行新右邊');
    X = inp('X'); Ans = mul(X, B); B = inp('B'); B = out(sub(B, Ans), '第 3 行新 y 係數');
    Ans = mul(X, C); C = inp('C'); Ans = out(sub(C, Ans), '第 3 行新 z 係數'); var z3 = Ans;
    var c3z = out(sub(mul(Y, Ans), mul(B, M)), '最底行 z 係數');
    Ans = mul(X, D); D = inp('D'); Ans = out(sub(D, Ans), '第 3 行新右邊'); var d3 = Ans;
    var d3b = sub(mul(Y, Ans), mul(B, A));
    ev.push({ t: 'end', x: d3b, lab: '最底行右邊' });
    return { ev: ev, rows: [[Y, M, A], [B, z3, d3], [c3z, d3b]] };
  }

  // ---------- formatting ----------
  function fmtR(x) {
    if (Object.is(x, -0)) x = 0;
    var r = Math.round(x);
    var s = Math.abs(x - r) < 1e-9 * Math.max(1, Math.abs(x)) ? String(r) : String(Number(x.toPrecision(10)));
    return s.replace(/-/g, '−');
  }
  function fmtC(z) {
    if (Math.abs(z.im) < 1e-9) return fmtR(z.re);
    var im = Math.abs(z.im) === 1 ? '' : fmtR(Math.abs(z.im));
    var imS = (z.im < 0 ? '−' : '+') + im + 'i';
    if (Math.abs(z.re) < 1e-9) return (z.im < 0 ? '−' : '') + im + 'i';
    return fmtR(z.re) + imS;
  }

  // ---------- decoder (balanced base, e.g. 1000) ----------
  function decodeInt(n, base) {
    var r = Math.round(n);
    if (Math.abs(n - r) > 1e-6 * Math.max(1, Math.abs(n))) return null;
    var cs = [], g = 0, m = r;
    while (m !== 0 && g++ < 12) {
      var rem = ((m % base) + base) % base;
      if (rem > base / 2) rem -= base;
      cs.push(rem);
      m = (m - rem) / base;
    }
    if (g >= 12) return null;
    if (!cs.length) cs.push(0);
    return cs;
  }
  function polyTex(cs, sym) {
    var out = '';
    for (var k = cs.length - 1; k >= 0; k--) {
      var c = cs[k];
      if (c === 0) continue;
      var mag = Math.abs(c), term;
      if (k === 0) term = String(mag);
      else term = (mag === 1 ? '' : String(mag)) + sym + (k >= 2 ? '^{' + k + '}' : '');
      out += out === '' ? (c < 0 ? '-' : '') + term : (c < 0 ? ' - ' : ' + ') + term;
    }
    return out === '' ? '0' : out;
  }
  function decode(z, base, sym) {
    var re = decodeInt(z.re, base), im = decodeInt(z.im, base);
    if (!re || !im) return null;
    var hasIm = im.some(function (c) { return c !== 0; });
    var reT = polyTex(re, sym), imT = polyTex(im, sym);
    var full;
    if (!hasIm) full = reT;
    else {
      var imPart = im.filter(function (c) { return c !== 0; }).length > 1 ? '(' + imT + ')b' : (imT === '1' ? 'b' : imT === '-1' ? '-b' : imT + 'b');
      full = re.every(function (c) { return c === 0; }) ? imPart : reT + (imPart.charAt(0) === '-' ? ' - ' + imPart.slice(1) : ' + ' + imPart);
    }
    return { re: reT, im: hasIm ? imT : null, full: full };
  }
  function parseCalcNumber(str) {
    var s = String(str).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/ｉ/g, 'i');
    if (!s) return null;
    if (/^[+-]?(\d*\.?\d+)?i$/.test(s)) {
      var co = s.replace('i', '');
      var v = co === '' || co === '+' ? 1 : co === '-' ? -1 : parseFloat(co);
      return Cx(0, v);
    }
    var m = /^([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(?:([+-])(\d*\.?\d+)?i)?$/i.exec(s);
    if (!m) return null;
    var re = parseFloat(m[1]);
    if (!m[2]) return Cx(re);
    var imv = m[3] === undefined ? 1 : parseFloat(m[3]);
    return Cx(re, m[2] === '-' ? -imv : imv);
  }

  window.ElimEngine = { Cx: Cx, parseEntry: parseEntry, run: run, fmtC: fmtC, decode: decode, parseCalcNumber: parseCalcNumber };

  // ---------- program listings (token lists) ----------
  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
    'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']], 'M': ['M', ['ALPHA', 'M+']],
    '+': ['+', ['+']], '−': ['−', ['−']], 'Ans': ['Ans', ['Ans']]
  };
  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };
  function sp(s) { return s.split(' '); }
  function rep(l) { return l.length === 1 ? ['?', '→', l[0], ':'] : { rep: l }; }
  var PROGS = [
    {
      id: 'elim', name: '消元', mode: 'CMPLX', steps: [
        { parts: [rep(['B', 'C', 'D'])], tip: '第 1 條方程嘅 y 係數、z 係數同右邊。x 係數一定係 1，所以唔使入。' },
        { parts: [rep(['X', 'Y']), sp('Y − X B → Y ◢')], tip: '呢度嘅 − 全部都係減號 <kbd class="kc">−</kbd>。XB 中間唔使打 ×。第 1 次出數：第 2 行新 y 係數。' },
        { parts: [rep(['M']), sp('M − X C → M ◢')], tip: '第 2 次出數：第 2 行新 z 係數。' },
        { parts: [rep(['A']), sp('A − X D → A ◢')], tip: '第 3 次出數：第 2 行新右邊。' },
        { parts: [rep(['X']), sp('X B :'), rep(['B']), sp('B − Ans → B ◢')], tip: '「XB:」係先計 XB 放入 Ans，之後再用。<kbd class="kc">Ans</kbd> 係右下角嗰粒。第 4 次出數：第 3 行新 y 係數。' },
        { parts: [sp('X C :'), rep(['C']), sp('C − Ans ◢')], tip: '第 5 次出數：第 3 行新 z 係數（只放喺 Ans，唔存入 C）。' },
        { parts: [sp('Y Ans − B M ◢')], tip: '第 6 次出數：最底行 z 係數。呢句唔使入數，上一個數撳 EXE 就自動出。' },
        { parts: [sp('X D :'), rep(['D']), sp('D − Ans ◢ Y Ans − B A')], tip: '第 7 次出數：第 3 行新右邊；再撳 EXE 出第 8 個：最底行右邊。程式完，唔使 ":"。入完撳 <kbd class="kc kc-mode">MODE</kbd><kbd class="kc">1</kbd> 返出去。' }
      ]
    },
    {
      id: 'det', name: '行列式＋向量積', mode: 'COMP', steps: [
        { parts: [rep(['A', 'B', 'C'])], tip: '第 1 行 $\\mathbf a = (a_1, a_2, a_3)$，依次入 A、B、C。' },
        { parts: [rep(['D', 'X', 'Y'])], tip: '第 2 行 $\\mathbf b = (b_1, b_2, b_3)$，依次入 D、X、Y。' },
        { parts: [sp('B Y − X C ◢ C D − A Y ◢ A X − B D ◢')], tip: '三句各出一個數，就係 $\\mathbf a \\times \\mathbf b$ 嘅三個分量。呢度嘅 − 全部都係減號。' },
        { parts: [rep(['M']), sp('B Y M − M X C :')], tip: '第 3 行 $\\mathbf c$ 嘅 $c_1$。' },
        { parts: [rep(['M']), sp('Ans + D M C − M Y A :')], tip: '$c_2$。' },
        { parts: [rep(['M']), sp('Ans + A X M − M D B')], tip: '$c_3$。最後一句唔使 ":"，入完撳 <kbd class="kc kc-mode">MODE</kbd><kbd class="kc">1</kbd> 返出去。' }
      ]
    }
  ];
  function flat(S) {
    var t = [];
    S.parts.forEach(function (p) { if (p.rep) p.rep.forEach(function (l) { t.push('?', '→', l, ':'); }); else t = t.concat(p); });
    return t;
  }
  function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '); }
  PROGS.forEach(function (P) {
    P.steps.forEach(function (S) { S.toks = flat(S); S.code = codeOf(S.toks); S.bytes = S.toks.length; });
    P.total = P.steps.reduce(function (a, S) { return a + S.bytes; }, 0);
    P.text = P.steps.map(function (S) { return S.toks.map(function (k) { return TOK[k][0]; }).join(''); }).join('');
    var stm = [], cur = [];
    P.steps.forEach(function (S) { S.toks.forEach(function (k) { cur.push(k); if (k === ':' || k === '◢') { stm.push(codeOf(cur).trim()); cur = []; } }); });
    if (cur.length) stm.push(codeOf(cur).trim());
    P.stmts = stm;
  });
  window.ElimEngine.PROGS = PROGS;

  if (typeof document === 'undefined') return;

  // =====================================================================
  // page
  // =====================================================================
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  var KTITLE = { '−': '減號鍵', '(−)': '負號鍵', '°′″': '度分秒鍵' };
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
  document.querySelectorAll('[data-pt]').forEach(function (el) { PROGS.forEach(function (P) { if (P.id === el.dataset.pt) el.textContent = P.total; }); });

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

  // ---------- program picker, steps list + focus mode ----------
  var pi = 0;
  try { var svp = localStorage.getItem('elim.prog'); PROGS.forEach(function (P, i) { if (P.id === svp) pi = i; }); } catch (e) { }
  var done = [];
  var linesEl = document.getElementById('lines');
  function key() { return 'elim.' + PROGS[pi].id + '.steps'; }
  function loadDone() {
    var P = PROGS[pi]; done = P.steps.map(function () { return false; });
    try { var s = JSON.parse(localStorage.getItem(key()) || 'null'); if (Array.isArray(s) && s.length === P.steps.length) done = s.map(Boolean); } catch (e) { }
  }
  function save() { try { localStorage.setItem(key(), JSON.stringify(done)); } catch (e) { } }
  document.getElementById('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'].map(function (l) {
    return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>';
  }).join('');
  function renderProg() {
    var P = PROGS[pi];
    document.querySelectorAll('[data-prog]').forEach(function (b) { var on = +b.dataset.prog === pi; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('btn-ink', on); b.classList.toggle('btn-ghost', !on); });
    document.getElementById('progNote').textContent = P.name + '：' + P.mode + ' 模式，共 ' + P.total + ' 步，部機要剩 ' + P.total + ' 位或以上先入得落。' + (P.id === 'elim' ? '全部都係實數嘅話，COMP 同 CMPLX 兩個模式出嘅數一樣；要用 1000 技加 i 嘅參數技巧就一定要 CMPLX。' : '');
    loadDone();
    linesEl.innerHTML = P.steps.map(function (S, i) {
      return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
        '<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
        keysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
    }).join('');
    document.getElementById('fullListing').textContent = P.stmts.join('\n');
    tex(linesEl);
    refresh();
  }
  function refresh() {
    var P = PROGS[pi], n = 0, b = 0;
    P.steps.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
    linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
    document.getElementById('progBar').style.width = (100 * b / P.total) + '%';
    document.getElementById('progText').textContent = n === P.steps.length ? '全部 ' + n + ' 組入晒，共 ' + P.total + ' 步。' : n + ' / ' + P.steps.length + ' 組，' + b + ' / ' + P.total + ' 步';
  }
  document.getElementById('progPick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-prog]'); if (!b) return;
    pi = +b.dataset.prog; try { localStorage.setItem('elim.prog', PROGS[pi].id); } catch (er) { }
    renderProg();
  });
  linesEl.addEventListener('change', function (e) { var li = e.target.closest('.line'); if (!li) return; done[+li.dataset.i] = e.target.checked; save(); refresh(); });
  linesEl.addEventListener('click', function (e) {
    if (e.target.closest('.tick')) return;
    var li = e.target.closest('.line'); if (!li) return;
    done[+li.dataset.i] = !done[+li.dataset.i]; save(); refresh();
  });
  document.getElementById('resetProg').addEventListener('click', function () { done = PROGS[pi].steps.map(function () { return false; }); save(); refresh(); });

  var focus = document.getElementById('focus'), cur = 0, lastFocus = null;
  function renderFocus() {
    var P = PROGS[pi], S = P.steps[cur], before = 0;
    for (var i = 0; i < cur; i++) before += P.steps[i].bytes;
    document.getElementById('focusTitle').textContent = P.name + '：第 ' + (cur + 1) + ' / ' + P.steps.length + ' 組';
    document.getElementById('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + P.total + ' 步';
    document.getElementById('focusBar').style.width = (100 * before / P.total) + '%';
    document.getElementById('focusCode').textContent = S.code;
    document.getElementById('focusKeys').innerHTML = keysHTML(S);
    document.getElementById('focusTip').innerHTML = S.tip || '';
    tex(document.getElementById('focusTip'));
    document.getElementById('focusPrev').disabled = cur === 0;
    document.getElementById('focusNext').textContent = cur === P.steps.length - 1 ? '入咗，完成' : '入咗，下一組';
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
    if (cur < PROGS[pi].steps.length - 1) { cur++; renderFocus(); } else { closeFocus(); document.getElementById('use').scrollIntoView(); }
  });
  document.addEventListener('keydown', function (e) {
    if (focus.hidden) return;
    if (e.key === 'Escape') closeFocus();
    else if (e.key === 'ArrowRight') document.getElementById('focusNext').click();
    else if (e.key === 'ArrowLeft') document.getElementById('focusPrev').click();
  });

  // ---------- LCD stepper ----------
  var INLAB = {
    elim: ['第 1 條 y 係數', '第 1 條 z 係數', '第 1 條右邊', '第 2 條 x 係數', '第 2 條 y 係數', '第 2 條 z 係數', '第 2 條右邊', '第 3 條 x 係數', '第 3 條 y 係數', '第 3 條 z 係數', '第 3 條右邊'],
    det: ['a₁', 'a₂', 'a₃', 'b₁', 'b₂', 'b₃', 'c₁', 'c₂', 'c₃']
  };
  function decodeNote(z, opt) {
    if (!opt || (!opt.k && !opt.b)) return '';
    var d = decode(z, 1000, 'k');
    return d ? '，解碼 = ' + d.full.replace(/\^\{(\d+)\}/g, '^$1').replace(/-/g, '−') : '，解唔到（唔係整數）';
  }
  function frames(res, prog, opt) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }], nOut = 0;
    res.ev.forEach(function (e) {
      var v = fmtC(e.x);
      if (e.t === 'in') f.push({ top: e.v + '?', bot: v, kind: 'in', hint: '輸入' + INLAB[prog][e.n] + ' = ' + v + '，撳 EXE' });
      else if (e.t === 'out') { nOut++; f.push({ top: '', bot: v, disp: true, kind: 'out', hint: '第 ' + nOut + ' 個輸出：' + e.lab + ' = ' + v + decodeNote(e.x, opt) + (prog === 'det' && nOut === 3 ? '（只想要向量積就撳 AC 停低，否則 EXE 繼續入第 3 行）' : '') }); }
      else if (e.t === 'end') f.push({ top: '', bot: v, kind: 'end', hint: e.lab + ' = ' + v + decodeNote(e.x, opt) + '（程式完）' });
    });
    return f;
  }
  function Stepper(lcd, hint) { this.lcd = lcd; this.hint = hint; this.f = []; this.i = 0; }
  Stepper.prototype.load = function (res, prog, opt) { this.f = frames(res, prog, opt); this.i = 0; this.show(); };
  Stepper.prototype.show = function () {
    var fr = this.f[this.i]; if (!fr) return;
    this.lcd.querySelector('.lcd-top').textContent = fr.top;
    this.lcd.querySelector('.lcd-bot').textContent = fr.bot;
    this.lcd.querySelector('[data-ind="disp"]').classList.toggle('on', !!fr.disp);
    if (this.hint) this.hint.textContent = (this.i + 1) + ' / ' + this.f.length + '：' + fr.hint;
  };
  Stepper.prototype.exe = function () { this.i = this.i < this.f.length - 1 ? this.i + 1 : 0; this.show(); };
  Stepper.prototype.restart = function () { this.i = 0; this.show(); };

  function vals(list, K) { return list.map(function (t) { return parseEntry(t, K, Cx(0, 1)); }); }

  // ---------- key-by-key table for the worked examples ----------
  function typeKeys(z) {
    var k = [];
    function digits(v) { String(v).split('').forEach(function (c) { k.push(c); }); }
    var re = z.re, im = z.im;
    if (im === 0) { if (re < 0) { k.push('(−)'); re = -re; } digits(re); return k; }
    if (re === 0) { if (im < 0) { k.push('(−)'); im = -im; } if (im !== 1) digits(im); k.push('ENG'); return k; }
    if (re < 0) { k.push('(−)'); re = -re; }
    digits(re);
    k.push(im < 0 ? '−' : '+'); im = Math.abs(im);
    if (im !== 1) digits(im);
    k.push('ENG');
    return k;
  }
  function keyRow(keys, scr) { return '<tr><td>' + keys.map(kc).join('') + '</td><td>' + scr + '</td></tr>'; }
  function exTable(res, opt, stop) {
    var ev = res.ev, rows = '', nOut = 0;
    function show(e) {
      if (e.t === 'in') return '<span class="num">' + e.v + '?</span>';
      var s = '<span class="num">' + esc(fmtC({ re: e.x.re, im: 0 })) + '</span>';
      if (Math.abs(e.x.im) > 1e-9) s += '　<small>（R⇔I）</small>';
      return s + (e.t === 'out' ? '　<small>（Disp）</small>' : '　<small>（程式完）</small>') + (opt && (opt.k || opt.b) ? '' : '');
    }
    function imRow(e) {
      if (Math.abs(e.x.im) < 1e-9) return '';
      return keyRow(['SHIFT', 'EXE'], '<span class="num">' + esc(fmtC({ re: 0, im: e.x.im })) + '</span>　<small>（虛部）</small>');
    }
    function dec(e) { var n = decodeNote(e.x, opt); return n ? '<br><small>' + esc(n.replace(/^，/, '')) + '</small>' : ''; }
    rows += keyRow(['Prog'], '（再撳放程式嗰個位）→ ' + show(ev[0]));
    for (var j = 0; j < ev.length - 1; j++) {
      var e = ev[j], nx = ev[j + 1];
      if (e.t === 'in') rows += keyRow(typeKeys(e.x).concat(['EXE']), show(nx) + (nx.t !== 'in' ? dec(nx) : ''));
      else rows += keyRow(['EXE'], show(nx) + (nx.t !== 'in' ? dec(nx) : ''));
      if (nx.t !== 'in') { rows += imRow(nx); if (nx.t === 'out') nOut++; }
      if (stop && nx.t === 'out' && nOut === stop) { rows += keyRow(['AC'], '離開程式，返回一般畫面'); break; }
    }
    return '<div class="scroll"><table class="order keytbl"><thead><tr><th>你撳</th><th>螢幕顯示</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  // ---------- hero demo ----------
  (function () {
    var st = new Stepper(document.getElementById('heroLcd'), null);
    var cap = document.getElementById('heroCap');
    st.load(run('det', vals(['1', '2', '3', '4', '5', '6', '7', '8', '10'], 1000)), 'det', null);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function caption() {
      var i = st.i, n = st.f.length;
      cap.textContent = i === n - 1 ? '行列式 = c · (a × b) = −3' : i >= 10 ? 'c = (7, 8, 10)' : i >= 7 ? 'a × b = (−3, 6, −3)' : 'a = (1, 2, 3)，b = (4, 5, 6)';
    }
    if (reduce) { st.i = st.f.length - 1; st.show(); caption(); return; }
    var timer;
    function tick() { st.exe(); caption(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 800); }
    caption();
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () { clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900); });
  })();

  // ---------- decoder ----------
  var decIn = document.getElementById('decIn'), decOut = document.getElementById('decOut'), decBase = 1000, decSym = 'k';
  function doDecode() {
    var z = parseCalcNumber(decIn.value);
    if (!decIn.value.trim()) { decOut.innerHTML = '<p class="note">入計數機出嗰個數，例如 1000994 或者 −1010+1002i。</p>'; return; }
    if (!z) { decOut.innerHTML = '<p class="err-msg">睇唔明呢個數。格式例如 1000994、−1996、−1010+1002i。</p>'; return; }
    var d = decode(z, decBase, decSym);
    if (!d) { decOut.innerHTML = '<p class="err-msg">唔係整數或者太大，解唔到。</p>'; return; }
    var h = '<p>實部：' + texStr(d.re) + '</p>';
    if (d.im) h += '<p>虛部（乘 b）：' + texStr(d.im) + '</p>';
    h += '<p class="dec-full">' + texStr('= ' + d.full) + '</p>';
    decOut.innerHTML = h;
  }
  decIn.addEventListener('input', doDecode);
  document.querySelectorAll('[data-base]').forEach(function (b) {
    b.addEventListener('click', function () {
      decBase = +b.dataset.base;
      document.querySelectorAll('[data-base]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      doDecode();
    });
  });
  document.querySelectorAll('[data-sym]').forEach(function (b) {
    b.addEventListener('click', function () {
      decSym = b.dataset.sym;
      document.querySelectorAll('[data-sym]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      doDecode();
    });
  });
  document.querySelectorAll('[data-fill]').forEach(function (b) {
    b.addEventListener('click', function () { decIn.value = b.dataset.fill; doDecode(); decIn.focus(); });
  });
  doDecode();

  // ---------- examples ----------
  var SYS = '\\begin{cases} x - y + z = 1 \\\\ 2x + ky + 3z = 4 \\\\ x + 3y + kz = ';
  var EXAMPLES = [
    {
      tag: '行列式＋參數', prog: 'det',
      en: 'Consider the system of linear equations in $x$, $y$ and $z$: $' + SYS + '3 \\end{cases}$ where $k$ is a real number. Find the range of values of $k$ such that the system has a unique solution.',
      zh: '考慮以下 $x$、$y$、$z$ 的線性方程組：$' + SYS + '3 \\end{cases}$ 其中 $k$ 為實數。求 $k$ 的值域使該方程組有唯一解。',
      list: ['1', '-1', '1', '2', 'k', '3', '1', '3', 'k'], opt: { k: true },
      setup: '用「行列式＋向量積」。係數矩陣三行係 $(1, -1, 1)$、$(2, k, 3)$、$(1, 3, k)$，$k$ 用 1000 代入。前兩行入完會先出 $\\mathbf a \\times \\mathbf b$ 三個數，唔使理，撳 EXE 行落去，再入第 3 行。',
      ans: '$k \\neq 2$ 且 $k \\neq -3$。',
      work: '計數機出 $1000994$，解碼 $= k^2 + k - 6 = (k - 2)(k + 3)$。唯一解即係行列式 $\\neq 0$。'
    },
    {
      tag: '消元＋參數', prog: 'elim',
      en: 'For the same system, find the value of $k$ such that the system has infinitely many solutions, and solve the system for this value of $k$.',
      zh: '同一個方程組，求 $k$ 的值使該方程組有無窮多解，並就此 $k$ 值解該方程組。',
      list: ['-1', '1', '1', '2', 'k', '3', '4', '1', '3', 'k', '3'], opt: { k: true },
      setup: '用「消元」。第 1 條 $x$ 係數係 1，所以第 1 行淨係入 $-1,\\ 1,\\ 1$（$y$ 係數、$z$ 係數、右邊）。$k$ 用 1000 代入。最底行係第 6 個同第 8 個輸出。',
      ans: '$k = 2$；解為 $x = \\dfrac{6 - 5t}{4},\\ y = \\dfrac{2 - t}{4},\\ z = t$（$t$ 為任意實數）。',
      work: '最底行：$z$ 係數（第 6 個輸出）$1000994 \\to k^2 + k - 6 = (k-2)(k+3)$，右邊（第 8 個輸出）$1996 \\to 2k - 4 = 2(k-2)$。$k = 2$ 時變成 $0 = 0$，無窮多解；$k = -3$ 時係 $0 = -10$，無解。$k = 2$ 再行一次：第 2 行 $4y + z = 2$，設 $z = t$ 就得到上面答案。'
    },
    {
      tag: '兩個參數：1000 同 i', prog: 'elim',
      en: 'Consider the system $' + SYS + 'b \\end{cases}$ It is given that the system is consistent when $k = -3$. Find the value of $b$.',
      zh: '考慮方程組 $' + SYS + 'b \\end{cases}$ 已知當 $k = -3$ 時方程組相容。求 $b$ 的值。',
      list: ['-1', '1', '1', '2', 'k', '3', '4', '1', '3', 'k', 'b'], opt: { k: true, b: true },
      setup: '用「消元」，要 CMPLX 模式。$k$ 喺係數入面，用 1000；$b$ 淨係喺右邊出現一次，用 $i$（撳 ENG）。最後一個數入 $i$。',
      ans: '$b = -7$',
      work: '最底行右邊（第 8 個輸出）出 $-1010 + 1002i$，解碼 $= -k - 10 + (k + 2)b$。$k = -3$ 時 $z$ 係數 $= 0$，要相容就要右邊 $= 3 - 10 - b = -7 - b = 0$，所以 $b = -7$。'
    },
    {
      tag: '普通數字消元', prog: 'elim',
      en: 'Solve the system of linear equations $\\begin{cases} x + 2y + z = 4 \\\\ 3x - y + 2z = -1 \\\\ 2x + y - z = 5 \\end{cases}$',
      zh: '解方程組 $\\begin{cases} x + 2y + z = 4 \\\\ 3x - y + 2z = -1 \\\\ 2x + y - z = 5 \\end{cases}$',
      list: ['2', '1', '4', '3', '-1', '2', '-1', '2', '1', '-1', '5'], opt: null,
      setup: '用「消元」。第 1 行尾三個 $2,\\ 1,\\ 4$；第 2 行 $3,\\ -1,\\ 2,\\ -1$；第 3 行 $2,\\ 1,\\ -1,\\ 5$。',
      ans: '$x = 1,\\ y = 2,\\ z = -1$',
      work: '最底行 $18z = -18$，所以 $z = -1$。第 2 行 $-7y - z = -13$，得 $y = 2$。第 1 行 $x + 2y + z = 4$，得 $x = 1$。'
    },
    {
      tag: '向量積同三角形面積', prog: 'det', stop: 3,
      en: 'Let $\\overrightarrow{OA} = \\mathbf{i} + 2\\mathbf{j} + 3\\mathbf{k}$ and $\\overrightarrow{OB} = 4\\mathbf{i} + 5\\mathbf{j} + 6\\mathbf{k}$. Find $\\overrightarrow{OA} \\times \\overrightarrow{OB}$, and hence find the area of $\\triangle OAB$.',
      zh: '設 $\\overrightarrow{OA} = \\mathbf{i} + 2\\mathbf{j} + 3\\mathbf{k}$，$\\overrightarrow{OB} = 4\\mathbf{i} + 5\\mathbf{j} + 6\\mathbf{k}$。求 $\\overrightarrow{OA} \\times \\overrightarrow{OB}$，並由此求 $\\triangle OAB$ 的面積。',
      list: ['1', '2', '3', '4', '5', '6', '7', '8', '10'], opt: null,
      setup: '用「行列式＋向量積」。第 1 行入 $\\overrightarrow{OA}$ 嘅 $(1, 2, 3)$，第 2 行入 $\\overrightarrow{OB}$ 嘅 $(4, 5, 6)$。只要向量積，出咗三個數就撳 AC。',
      ans: '$\\overrightarrow{OA} \\times \\overrightarrow{OB} = -3\\mathbf{i} + 6\\mathbf{j} - 3\\mathbf{k}$；面積 $= \\dfrac{3\\sqrt{6}}{2}$。',
      work: '面積 $= \\tfrac12 |\\overrightarrow{OA} \\times \\overrightarrow{OB}| = \\tfrac12 \\sqrt{(-3)^2 + 6^2 + (-3)^2} = \\tfrac12 \\sqrt{54} = \\dfrac{3\\sqrt{6}}{2}$。'
    },
    {
      tag: '三個向量嘅體積', prog: 'det',
      en: 'Let $\\overrightarrow{OA} = (1, 2, 3)$, $\\overrightarrow{OB} = (4, 5, 6)$ and $\\overrightarrow{OC} = (7, 8, 10)$. Find the volume of the tetrahedron $OABC$.',
      zh: '設 $\\overrightarrow{OA} = (1, 2, 3)$，$\\overrightarrow{OB} = (4, 5, 6)$，$\\overrightarrow{OC} = (7, 8, 10)$。求四面體 $OABC$ 的體積。',
      list: ['1', '2', '3', '4', '5', '6', '7', '8', '10'], opt: null,
      setup: '用「行列式＋向量積」。三行依次入 $\\overrightarrow{OA}$、$\\overrightarrow{OB}$、$\\overrightarrow{OC}$。',
      ans: '體積 $= \\dfrac12$。',
      work: '行列式 $= \\overrightarrow{OC} \\cdot (\\overrightarrow{OA} \\times \\overrightarrow{OB}) = -3$，平行六面體體積 $= |-3| = 3$，四面體體積 $= \\tfrac16 \\times 3 = \\tfrac12$。'
    }
  ];
  var exlist = document.getElementById('exlist');
  exlist.innerHTML = EXAMPLES.map(function (ex, i) {
    var res = run(ex.prog, vals(ex.list, 1000));
    return '<article class="ex" data-i="' + i + '"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
      '<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
      '<div class="ex-btns"><button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
      '<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
      '<div class="ex-panel" id="exin' + i + '" hidden><p>' + ex.setup + '</p>' + exTable(res, ex.opt, ex.stop) + '</div>' +
      '<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><p class="work">' + ex.work + '</p></div></div></article>';
  }).join('');
  exlist.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    var panel = document.getElementById(b.getAttribute('aria-controls'));
    var open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
  });

  // ---------- try it ----------
  var tmode = 'elim';
  var GRID = {
    det: [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '10']],
    elim: [['1', '-1', '1', '1'], ['2', 'k', '3', '4'], ['1', '3', 'k', 'b']]
  };
  var gridEl = document.getElementById('grid'), tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  function renderGrid() {
    var g = GRID[tmode], heads = tmode === 'det' ? ['', '', ''] : ['x', 'y', 'z', '右邊'];
    gridEl.className = 'grid grid-' + tmode;
    gridEl.innerHTML = (tmode === 'elim' ? heads.map(function (h) { return '<span class="gh">' + h + '</span>'; }).join('') : '') +
      g.map(function (row, r) {
        return row.map(function (v, c) {
          var fixed = tmode === 'elim' && r === 0 && c === 0;
          var lab = tmode === 'det' ? '第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 個（' + 'abc'.charAt(r) + '）' : '第 ' + (r + 1) + ' 行第 ' + (c + 1) + ' 個';
          return '<input id="g' + r + c + '" aria-label="' + lab + '" data-r="' + r + '" data-c="' + c + '" value="' + esc(v) + '"' + (fixed ? ' disabled title="消元第 1 行 x 係數一定係 1"' : '') + ' autocomplete="off" spellcheck="false">';
        }).join('');
      }).join('');
  }
  function computeTry() {
    var g = GRID[tmode], bad = false, usesK = false, usesB = false, list = [];
    gridEl.querySelectorAll('input').forEach(function (el) {
      g[+el.dataset.r][+el.dataset.c] = el.value;
      var ok = true;
      try { parseEntry(el.value, 1000, Cx(0, 1)); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
      if (/[ka]/.test(el.value)) usesK = true;
      if (/b/.test(el.value)) usesB = true;
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入數字、k、b，例如 2k+1、k^2、3b。</p>'; return; }
    if (tmode === 'det' && usesB) { tryRes.innerHTML = '<p class="err-msg">行列式＋向量積係 COMP 程式，用唔到 i，所以唔可以入 b。</p>'; return; }
    if (tmode === 'det') g.forEach(function (row) { list = list.concat(row); });
    else list = [g[0][1], g[0][2], g[0][3]].concat(g[1], g[2]);
    var res;
    try { res = run(tmode, vals(list, 1000)); } catch (e) { tryRes.innerHTML = '<p class="err-msg">計唔到（有除以 0）。</p>'; return; }
    var opt = { k: usesK, b: usesB };
    tryStep.load(res, tmode, opt);
    var h = '', par = usesK || usesB;
    function show(lab, z) {
      var d = par ? decode(z, 1000, 'k') : null;
      return '<tr><td>' + lab + '</td><td class="num">' + esc(fmtC(z)) + '</td>' + (par ? '<td>' + (d ? texStr(d.full) : '解唔到') + '</td>' : '') + '</tr>';
    }
    var head = '<tr><th>項目</th><th>計數機出</th>' + (par ? '<th>解碼</th>' : '') + '</tr>';
    if (tmode === 'det') h = '<div class="scroll"><table class="io"><thead>' + head + '</thead><tbody>' + show('a × b 第 1 個分量', res.cross[0]) + show('a × b 第 2 個分量', res.cross[1]) + show('a × b 第 3 個分量', res.cross[2]) + show('行列式', res.det) + '</tbody></table></div>';
    else {
      var r = res.rows;
      h = '<div class="scroll"><table class="io"><thead>' + head + '</thead><tbody>' +
        show('(1) 第 2 行新 y 係數', r[0][0]) + show('(2) 第 2 行新 z 係數', r[0][1]) + show('(3) 第 2 行新右邊', r[0][2]) +
        show('(4) 第 3 行新 y 係數', r[1][0]) + show('(5) 第 3 行新 z 係數', r[1][1]) + show('(6) 最底行 z 係數', r[2][0]) +
        show('(7) 第 3 行新右邊', r[1][2]) + show('(8) 最底行右邊', r[2][1]) + '</tbody></table></div>';
    }
    if (par) h += '<p class="note">k 用 1000 代入' + (usesB ? '，b 用 i 代入' : '') + '。</p>';
    tryRes.innerHTML = h;
  }
  document.querySelectorAll('input[name="tmode"]').forEach(function (r) {
    r.addEventListener('change', function () { tmode = r.value; renderGrid(); computeTry(); });
  });
  gridEl.addEventListener('input', computeTry);
  document.getElementById('try').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'exe') tryStep.exe(); else tryStep.restart();
  });
  renderGrid(); computeTry();

  // ---------- simulator links follow the chosen program ----------
  (function () {
    function upd() { document.querySelectorAll('[data-sim]').forEach(function (a) { a.href = '/?p=' + PROGS[pi].id; }); }
    upd();
    document.addEventListener('click', function (e) { if (e.target.closest('[data-prog]')) setTimeout(upd, 0); if (e.target.closest('[data-sim]')) upd(); }, true);
  })();

  // ---------- tabs ----------
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.tabs a'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) tabLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section').forEach(function (s) { io.observe(s); });
  }
  renderProg();
  tex(document.body);
})();

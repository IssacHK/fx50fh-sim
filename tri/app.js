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

  // ---------- complex numbers ----------
  function Z(re, im) { return { re: re, im: im || 0 }; }
  function add(a, b) { return Z(a.re + b.re, a.im + b.im); }
  function sub(a, b) { return Z(a.re - b.re, a.im - b.im); }
  function mul(a, b) { return Z(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function div(a, b) {
    var d = b.re * b.re + b.im * b.im;
    if (d === 0) throw new Error('Math ERROR');
    return Z((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function conj(a) { return Z(a.re, -a.im); }
  function abs(a) { return Z(Math.hypot(a.re, a.im)); }
  function sc(k, a) { return Z(k * a.re, k * a.im); }

  // ---------- the three programs, statement by statement ----------
  // z1, z2, z3 are the vertices as complex numbers x + yi
  function run(v, z1, z2, z3) {
    var ev = [];
    if (v === 'rev') return runRev(z1, z2, z3);
    function out(z, key, last) { ev.push({ t: last ? 'end' : 'out', z: z, key: key }); }
    ev.push({ t: 'in', v: 'A', z: z1 }, { t: 'in', v: 'B', z: z2 }, { t: 'in', v: 'C', z: z3 });
    var A = z1, B = z2, C = z3, D, M, X, Y, res = {};
    try {
      if (v !== 'oi') { D = sc(1 / 3, add(add(A, B), C)); res.G = D; out(D, 'G'); }
      if (v === 'all') M = D;
      B = sub(B, A);
      X = div(sub(C, A), B);
      if (v === 'gorh') {
        Y = add(A, div(mul(mul(B, X), sub(Z(1), conj(X))), sub(X, conj(X))));
        res.O = Y; out(Y, 'O');
        res.R = abs(sub(A, Y)); out(res.R, 'R');
        res.H = sub(sc(3, D), sc(2, Y)); out(res.H, 'H', true);
      } else {
        D = abs(X);
        Y = add(A, div(mul(B, sub(X, mul(D, D))), sub(X, conj(X))));
        res.O = Y; out(Y, 'O');
        res.I = add(A, div(mul(B, add(D, X)), add(add(D, abs(sub(Z(1), X))), Z(1))));
        out(res.I, 'I', v === 'oi');
        if (v === 'all') { res.H = sub(sc(3, M), sc(2, Y)); out(res.H, 'H', true); }
      }
    } catch (e) { ev.push({ t: 'err' }); return { ev: ev, res: res, err: true }; }
    return { ev: ev, res: res, err: false };
  }

  // reverse: z1 = A, z2 = B, z3 = I (stored in A, M, X) -> C = I - i (I - A)(I - B) / (A - B) * tan(arg((I - B) / (I - A)))
  function runRev(zA, zB, zI) {
    var ev = [{ t: 'in', v: 'A', z: zA }, { t: 'in', v: 'M', z: zB }, { t: 'in', v: 'X', z: zI }], res = {};
    try {
      var Y = sub(zA, zB), D = sub(zI, zA), Bq = sub(zI, zB);
      var q = div(Bq, D);
      if (q.re === 0 && q.im === 0) throw new Error('Math ERROR');
      var th = Math.atan2(q.im, q.re);
      if (Math.abs(Math.cos(th)) < 1e-12) throw new Error('Math ERROR');
      var Cc = sub(zI, mul(div(mul(Z(0, 1), mul(D, Bq)), Y), Z(Math.tan(th))));
      res.C = Cc; ev.push({ t: 'end', z: Cc, key: 'C' });
    } catch (e) { ev.push({ t: 'err' }); return { ev: ev, res: res, err: true, rev: true }; }
    return { ev: ev, res: res, err: false, rev: true };
  }

  // all four centres (and R) by plain coordinate geometry, for the "by hand" lines
  function centres(p) {
    var x1 = p[0][0], y1 = p[0][1], x2 = p[1][0], y2 = p[1][1], x3 = p[2][0], y3 = p[2][1];
    var d = 2 * ((x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1));
    if (d === 0) return null;
    var w2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1), v2 = (x3 - x1) * (x3 - x1) + (y3 - y1) * (y3 - y1);
    var O = Z(x1 + ((y3 - y1) * w2 - (y2 - y1) * v2) / d, y1 + ((x2 - x1) * v2 - (x3 - x1) * w2) / d);
    var G = Z((x1 + x2 + x3) / 3, (y1 + y2 + y3) / 3);
    var la = Math.hypot(x2 - x3, y2 - y3), lb = Math.hypot(x3 - x1, y3 - y1), lc = Math.hypot(x1 - x2, y1 - y2), s = la + lb + lc;
    return {
      G: G, O: O, H: Z(3 * G.re - 2 * O.re, 3 * G.im - 2 * O.im), R: Z(Math.hypot(x1 - O.re, y1 - O.im)),
      I: Z((la * x1 + lb * x2 + lc * x3) / s, (la * y1 + lb * y2 + lc * y3) / s)
    };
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
  function fmtZ(z) {
    var re = fmt(z.re), im = fmt(Math.abs(z.im) < 1e-11 ? 0 : z.im);
    if (im === '0') return re;
    if (re === '0') return (im === '1' ? '' : im === '−1' ? '−' : im) + 'i';
    var a = im.replace('−', '');
    return re + (im.charAt(0) === '−' ? '−' : '+') + (a === '1' ? '' : a) + 'i';
  }
  function nearFrac(x) {
    for (var d = 1; d <= 60; d++) {
      var n = Math.round(x * d);
      if (Math.abs(x - n / d) < 1e-9 * Math.max(1, Math.abs(x))) return [n, d];
    }
    return null;
  }

  // ---------- program listings ----------
  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
    'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']], 'M': ['M', ['ALPHA', 'M+']],
    '+': ['+', ['+']], '−': ['−', ['−']], '÷': ['÷', ['÷']], '(': ['(', ['(']], ')': [')', [')']], '²': ['²', ['x²']],
    'Conjg(': ['Conjg(', ['SHIFT', ',']], 'Abs(': ['Abs(', ['SHIFT', ')']],
    'i': ['i', ['ENG']], '⁻¹': ['⁻¹', ['x⁻¹']], 'tan(': ['tan(', ['tan']], 'arg(': ['arg(', ['SHIFT', '(']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };

  function sp(s) { return s.split(' '); }
  var IN = { parts: [{ rep: ['A', 'B', 'C'] }], tip: '三個頂點，每個點當一個複數入：(x, y) 入做 x + yi。' };
  var NORM = 'B − A → B : ( C − A ) ÷ B → X :';
  var VERS = [
    {
      id: 'oi', name: '外心＋內心', short: '外心 O、內心 I', fits: true,
      outs: ['O', 'I'],
      steps: [IN,
        { parts: [sp(NORM + ' Abs( X → D :')], tip: 'Abs( 係 SHIFT ) 。後面唔使閂括號，→ 會自動補返。' },
        { parts: [sp('A + B ( X − D ² ) ÷ ( X − Conjg( X ◢')], tip: 'Conjg( 係 SHIFT ,（逗號掣）。◢ 之前唔使閂括號。呢句出外心。' },
        { parts: [sp('A + B ( D + X ) ÷ ( D + Abs( 1 − X ) + 1 )')], tip: '最後一句出內心，尾嗰個 ) 要撳。入完撳 MODE 1 返出去。' }]
    },
    {
      id: 'gorh', name: '形心＋外心＋半徑＋垂心', short: '形心 G、外心 O、半徑 R、垂心 H', fits: true,
      outs: ['G', 'O', 'R', 'H'],
      steps: [IN,
        { parts: [sp('( A + B + C ) ÷ 3 → D ◢')], tip: '先出形心，同時存入 D，留返計垂心。' },
        { parts: [sp(NORM)] },
        { parts: [sp('A + B X ( 1 − Conjg( X ) ) ÷ ( X − Conjg( X → Y ◢')], tip: 'Conjg( 係 SHIFT ,（逗號掣）。出外心，同時存入 Y。' },
        { parts: [sp('Abs( A − Y ◢ 3 D − 2 Y')], tip: 'Abs( 係 SHIFT ) 。先出半徑，最後出垂心 H = 3G − 2O。入完撳 MODE 1 返出去。' }]
    },
    {
      id: 'all', name: '四心全部', short: '形心 G、外心 O、內心 I、垂心 H', fits: false,
      outs: ['G', 'O', 'I', 'H'],
      steps: [IN,
        { parts: [sp('( A + B + C ) ÷ 3 → M ◢')], tip: '先出形心，存入 M。' },
        { parts: [sp(NORM + ' Abs( X → D :')], tip: 'Abs( 係 SHIFT ) 。' },
        { parts: [sp('A + B ( X − D ² ) ÷ ( X − Conjg( X → Y ◢')], tip: 'Conjg( 係 SHIFT ,（逗號掣）。出外心，存入 Y。' },
        { parts: [sp('A + B ( D + X ) ÷ ( D + Abs( 1 − X ) + 1 ◢')], tip: '出內心。' },
        { parts: [sp('3 M − 2 Y')], tip: '最後出垂心 H = 3G − 2O。入完撳 MODE 1 返出去。' }]
    },
    {
      id: 'rev', name: '倒推第三個頂點', short: '第三個頂點 C（由 A、B、內心 I 倒推）', fits: true, rev: true,
      outs: ['C'],
      steps: [
        { parts: [sp('? → A : ? → M :')], tip: '先入 A 同 B：每個點 (x, y) 入做 x + yi，B 入咗 M。' },
        { parts: [sp('A − M → Y :')], tip: 'Y = A − B（即係 −d，d 係由 A 去 B 嘅向量）。' },
        { parts: [sp('? → X :')], tip: '入內心 I，存入 X。' },
        { parts: [sp('X − A → D : X − M → B :')], tip: 'D = I − A，B 改存 I − B（呢個 B 唔再係頂點 B）。' },
        { parts: [sp('X − i D B Y ⁻¹ tan( arg( B ÷ D')], tip: 'i 係 ENG，Y⁻¹ 即係撳 Y 再撳 x⁻¹ 掣，tan( 係 tan 掣，arg( 係 SHIFT ( 。尾嗰兩個 ) 唔使撳。出 C。入完撳 MODE 1 返出去。' }]
    }
  ];
  function flat(S) {
    var t = [];
    S.parts.forEach(function (p) { if (p.rep) p.rep.forEach(function (l) { t.push('?', '→', l, ':'); }); else t = t.concat(p); });
    return t;
  }
  function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '); }
  VERS.forEach(function (V) {
    V.steps.forEach(function (S) { S.toks = flat(S); S.code = codeOf(S.toks); S.bytes = S.toks.length; });
    V.total = V.steps.reduce(function (a, S) { return a + S.bytes; }, 0);
    var stm = [], cur = [];
    V.steps.forEach(function (S) { S.toks.forEach(function (k) { cur.push(k); if (k === ':' || k === '◢') { stm.push(codeOf(cur).trim()); cur = []; } }); });
    if (cur.length) stm.push(codeOf(cur).trim());
    V.stmts = stm;
  });

  window.TriEngine = { run: run, centres: centres, parseNum: parseNum, fmt: fmt, fmtZ: fmtZ, VERS: VERS };
  if (typeof document === 'undefined') return;

  // =====================================================================
  // page
  // =====================================================================
  var NAME = { C: '第三個頂點 C', G: '形心 G', O: '外心 O', I: '內心 I', H: '垂心 H', R: '外接圓半徑 R' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  var KTITLE = { '−': '減號鍵', '(−)': '負號鍵', '°′″': '度分秒鍵', ',': '逗號鍵' };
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
  function numTex(x) {
    if (Math.abs(x) < 1e-11) x = 0;
    var q = nearFrac(x);
    if (q) { var a = Math.abs(q[0]); return (q[0] < 0 ? '-' : '') + (q[1] === 1 ? String(a) : '\\frac{' + a + '}{' + q[1] + '}'); }
    return fmt(x).replace('−', '-');
  }
  function ptTex(z) { return '(' + numTex(z.re) + ',\\ ' + numTex(z.im) + ')'; }

  var vi = 0;
  try { var sv = localStorage.getItem('tri.ver'); if (sv) VERS.forEach(function (V, i) { if (V.id === sv) vi = i; }); } catch (e) { }

  function grp(k) {
    return '<span class="grp"><span class="glab">' + esc(TOK[k][0]) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>';
  }
  function repHTML(letters) {
    var g = grp('?') + grp('→') + '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
    var ls = letters.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('');
    return '<div class="rep"><p class="rep-note">同一組鍵撳 ' + letters.length + ' 次，字母順序係 ' + letters.join('、') + '</p><div class="keys">' + g + '</div><div class="letters">' + ls + '</div></div>';
  }
  function keysHTML(S) {
    return S.parts.map(function (p) { return p.rep ? repHTML(p.rep) : '<div class="keys">' + p.map(grp).join('') + '</div>'; }).join('');
  }
  document.getElementById('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'].map(function (l) {
    return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>';
  }).join('');

  // ---------- version picker, steps, progress ----------
  var linesEl = document.getElementById('lines'), done = [];
  function key() { return 'tri.' + VERS[vi].id + '.steps'; }
  function load() {
    var V = VERS[vi]; done = V.steps.map(function () { return false; });
    try { var s = JSON.parse(localStorage.getItem(key()) || 'null'); if (Array.isArray(s) && s.length === V.steps.length) done = s.map(Boolean); } catch (e) { }
  }
  function save() { try { localStorage.setItem(key(), JSON.stringify(done)); } catch (e) { } }
  function renderVersion() {
    var V = VERS[vi];
    document.querySelectorAll('[data-ver]').forEach(function (b) { var on = +b.dataset.ver === vi; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('btn-ink', on); b.classList.toggle('btn-ghost', !on); });
    document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = V.total; });
    document.getElementById('verNote').innerHTML = '呢個版本出：' + V.short + '。共 ' + V.total + ' 步，部機要剩 ' + V.total + ' 位或以上先入得落。';
    load();
    linesEl.innerHTML = V.steps.map(function (S, i) {
      return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
        '<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
        keysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
    }).join('');
    document.getElementById('fullListing').textContent = V.stmts.join('\n');
    document.getElementById('outTable').innerHTML = V.outs.map(function (k, i) {
      var last = i === V.outs.length - 1;
      return '<tr class="out"><td>' + (last ? '完' : 'Disp') + '</td><td>' + NAME[k] + (k === 'R' ? '（得一個數）' : '：先出 $x$，撳 SHIFT EXE 出 $y$') + '</td></tr>';
    }).join('');
    tex(document.getElementById('outTable'));
    refresh();
    examplesLoad(); renderGrid(); computeTry();
  }
  function refresh() {
    var V = VERS[vi], n = 0, b = 0;
    V.steps.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
    linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
    document.getElementById('progBar').style.width = (100 * b / V.total) + '%';
    document.getElementById('progText').textContent = n === V.steps.length ? '全部 ' + n + ' 組入晒，共 ' + V.total + ' 步。' : n + ' / ' + V.steps.length + ' 組，' + b + ' / ' + V.total + ' 步';
  }
  document.getElementById('verPick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ver]'); if (!b) return;
    vi = +b.dataset.ver; try { localStorage.setItem('tri.ver', VERS[vi].id); } catch (er) { }
    renderVersion();
  });
  linesEl.addEventListener('change', function (e) { var li = e.target.closest('.line'); if (!li) return; done[+li.dataset.i] = e.target.checked; save(); refresh(); });
  linesEl.addEventListener('click', function (e) {
    if (e.target.closest('.tick')) return;
    var li = e.target.closest('.line'); if (!li) return;
    done[+li.dataset.i] = !done[+li.dataset.i]; save(); refresh();
  });
  document.getElementById('resetProg').addEventListener('click', function () { done = VERS[vi].steps.map(function () { return false; }); save(); refresh(); });

  var focus = document.getElementById('focus'), cur = 0, lastFocus = null;
  function renderFocus() {
    var V = VERS[vi], S = V.steps[cur], before = 0;
    for (var i = 0; i < cur; i++) before += V.steps[i].bytes;
    document.getElementById('focusTitle').textContent = V.name + '：第 ' + (cur + 1) + ' / ' + V.steps.length + ' 組';
    document.getElementById('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + V.total + ' 步';
    document.getElementById('focusBar').style.width = (100 * before / V.total) + '%';
    document.getElementById('focusCode').textContent = S.code;
    document.getElementById('focusKeys').innerHTML = keysHTML(S);
    document.getElementById('focusTip').innerHTML = S.tip || '';
    document.getElementById('focusPrev').disabled = cur === 0;
    document.getElementById('focusNext').textContent = cur === V.steps.length - 1 ? '入咗，完成' : '入咗，下一組';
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
    if (cur < VERS[vi].steps.length - 1) { cur++; renderFocus(); } else { closeFocus(); document.getElementById('use').scrollIntoView(); }
  });
  document.addEventListener('keydown', function (e) {
    if (focus.hidden) return;
    if (e.key === 'Escape') closeFocus();
    else if (e.key === 'ArrowRight') document.getElementById('focusNext').click();
    else if (e.key === 'ArrowLeft') document.getElementById('focusPrev').click();
  });

  // ---------- LCD stepper: x first, then y after SHIFT EXE ----------
  var PT = { A: '第 1 點', B: '第 2 點', C: '第 3 點' }, PTREV = { A: '點 A', M: '點 B', X: '內心 I' };
  function frames(res) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
    res.ev.forEach(function (e) {
      if (e.t === 'in') f.push({ top: e.v + '?', bot: fmtZ(e.z), hint: '輸入' + (res.rev ? PTREV : PT)[e.v] + ' ' + fmtZ(e.z) + '（i 係 ENG），撳 EXE' });
      else if (e.t === 'err') f.push({ top: 'Math ERROR', bot: '', hint: res.rev ? 'Math ERROR：A 同 B 重複，I 同 A 或 B 重複，或者 I 喺以 AB 為直徑嘅圓上' : 'Math ERROR：三點喺同一條直線上，或者有兩點重複' });
      else {
        var last = e.t === 'end', nm = NAME[e.key];
        if (e.key === 'R') { f.push({ top: '', bot: fmt(e.z.re), disp: !last, hint: nm + ' = ' + fmt(e.z.re) + (last ? '（程式完）' : '，撳 EXE 繼續') }); return; }
        f.push({ top: '', bot: fmt(e.z.re), disp: !last, ri: true, hint: nm + ' 嘅 x = ' + fmt(e.z.re) + '，撳 SHIFT EXE 睇 y' });
        f.push({ top: '', bot: fmt(e.z.im) + 'i', disp: !last, ri: true, hint: '（撳咗 SHIFT EXE）' + nm + ' 嘅 y = ' + fmt(e.z.im) + (last ? '（程式完）' : '，撳 EXE 繼續') });
      }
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
    this.lcd.querySelector('[data-ind="ri"]').classList.toggle('on', !!fr.ri);
    if (this.hint) this.hint.textContent = (this.i + 1) + ' / ' + this.f.length + '：' + fr.hint;
  };
  Stepper.prototype.exe = function () { this.i = this.i < this.f.length - 1 ? this.i + 1 : 0; this.show(); };
  Stepper.prototype.restart = function () { this.i = 0; this.show(); };
  function runPts(p, v) { return run(v || VERS[vi].id, Z(p[0][0], p[0][1]), Z(p[1][0], p[1][1]), Z(p[2][0], p[2][1])); }

  // ---------- hero demo ----------
  (function () {
    var st = new Stepper(document.getElementById('heroLcd'), null);
    var cap = document.getElementById('heroCap');
    st.load(runPts([[0, 0], [6, 0], [0, 8]], 'oi'));
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function caption() { cap.textContent = st.i >= st.f.length - 4 ? '外心 (3, 4)，內心 (2, 2)' : 'A(0, 0)，B(6, 0)，C(0, 8)'; }
    if (reduce) { st.i = st.f.length - 1; st.show(); caption(); return; }
    var timer;
    function tick() { st.exe(); caption(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 900); }
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () { clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900); });
  })();

  var EXAMPLES = [
    {
      tag: '四心',
      en: 'The coordinates of the vertices of $\\triangle ABC$ are $A(0,\\ 0)$, $B(6,\\ 0)$ and $C(0,\\ 8)$. Find the coordinates of the circumcentre, the in-centre, the centroid and the orthocentre of $\\triangle ABC$.',
      zh: '$\\triangle ABC$ 的頂點坐標為 $A(0,\\ 0)$、$B(6,\\ 0)$ 及 $C(0,\\ 8)$。求 $\\triangle ABC$ 的外心、內心、形心及垂心的坐標。',
      pts: [[0, 0], [6, 0], [0, 8]],
      setup: '三點嘅 $(0,\\ 0)$ 入 0，$(6,\\ 0)$ 入 6，$(0,\\ 8)$ 係 $x$ 為 0，直接撳 8 ENG。逐粒掣見下表。',
      ans: '外心 $(3,\\ 4)$，內心 $(2,\\ 2)$，形心 $(2,\\ \\tfrac{8}{3})$，垂心 $(0,\\ 0)$',
      work: '直角喺 $A$，所以外心係斜邊 $BC$ 嘅中點，垂心就係 $A$ 本身。用外心＋內心版本嘅話：形心 $= (\\tfrac{0 + 6 + 0}{3},\\ \\tfrac{0 + 0 + 8}{3})$，垂心 $= (6 - 2 \\times 3,\\ 8 - 2 \\times 4) = (0,\\ 0)$。'
    },
    {
      tag: '外接圓',
      en: 'The coordinates of $A$, $B$ and $C$ are $(1,\\ 2)$, $(7,\\ 2)$ and $(4,\\ 6)$ respectively. Find the equation of the circle passing through $A$, $B$ and $C$.',
      zh: '$A$、$B$ 及 $C$ 的坐標分別為 $(1,\\ 2)$、$(7,\\ 2)$ 及 $(4,\\ 6)$。求通過 $A$、$B$ 及 $C$ 的圓的方程。',
      pts: [[1, 2], [7, 2], [4, 6]],
      setup: '三點入 $1 + 2i$、$7 + 2i$、$4 + 6i$。',
      ans: '$4x^2 + 4y^2 - 32x - 23y + 58 = 0$',
      work: '外心 $= (4,\\ 2.875) = (4,\\ \\tfrac{23}{8})$，半徑 $= 3.125 = \\tfrac{25}{8}$（形心＋外心＋半徑＋垂心版本直接出 $R$；其他版本用 $A$ 同外心計距離）。所以 $(x - 4)^2 + (y - \\tfrac{23}{8})^2 = (\\tfrac{25}{8})^2$，展開乘 4 就係答案。代 $A$、$B$、$C$ 入去都等於 0。'
    },
    {
      tag: '垂心',
      en: 'The coordinates of $A$, $B$ and $C$ are $(-2,\\ 1)$, $(4,\\ -3)$ and $(2,\\ 5)$ respectively. Find the coordinates of the orthocentre of $\\triangle ABC$.',
      zh: '$A$、$B$ 及 $C$ 的坐標分別為 $(-2,\\ 1)$、$(4,\\ -3)$ 及 $(2,\\ 5)$。求 $\\triangle ABC$ 的垂心的坐標。',
      pts: [[-2, 1], [4, -3], [2, 5]],
      setup: '三點入 $-2 + i$、$4 - 3i$、$2 + 5i$。負數開頭用 (−) 掣；$-3i$ 中間嗰個係減號。',
      ans: '垂心 $= (-0.4,\\ 1.4) = (-\\tfrac{2}{5},\\ \\tfrac{7}{5})$',
      work: '外心 $= (2.2,\\ 0.8)$。垂心 $= (x_1 + x_2 + x_3 - 2O_x,\\ y_1 + y_2 + y_3 - 2O_y) = (4 - 4.4,\\ 3 - 1.6)$。檢查：$AH = (1.6,\\ 0.4)$，$BC = (-2,\\ 8)$，點積 $= -3.2 + 3.2 = 0$。'
    }
  ];
  var EXAMPLES_REV = [
    {
      tag: '倒推 C',
      en: 'The coordinates of $A$ and $B$ are $(0,\\ 0)$ and $(14,\\ 0)$ respectively. $I(6,\\ 4)$ is the in-centre of $\\triangle ABC$. Find the coordinates of $C$.',
      zh: '$A$、$B$ 的坐標分別為 $(0,\\ 0)$ 及 $(14,\\ 0)$。$I(6,\\ 4)$ 是 $\\triangle ABC$ 的內心。求 $C$ 的坐標。',
      pts: [[0, 0], [14, 0], [6, 4]],
      setup: '用「倒推第三個頂點」。三個輸入係 A、B、I，B 入咗 M，I 入咗 X。A 同 B 喺 $x$ 軸上，直接入 0 同 14；$I$ 入 $6 + 4i$。逐粒掣見下表。',
      ans: '$C = (5,\\ 12)$',
      work: '驗算：$BC = 15$、$CA = 13$、$AB = 14$，內心 $= \\dfrac{15A + 13B + 14C}{15 + 13 + 14} = \\dfrac{(0 + 182 + 70,\\ 0 + 0 + 168)}{42} = (6,\\ 4)$。'
    },
    {
      tag: '倒推 C（頂點唔喺原點）',
      en: 'The coordinates of $A$ and $B$ are $(1,\\ 2)$ and $(7,\\ 2)$ respectively. The in-centre of $\\triangle ABC$ is $I(4,\\ 3.5)$. Find the coordinates of $C$.',
      zh: '$A$、$B$ 的坐標分別為 $(1,\\ 2)$ 及 $(7,\\ 2)$。$\\triangle ABC$ 的內心為 $I(4,\\ 3.5)$。求 $C$ 的坐標。',
      pts: [[1, 2], [7, 2], [4, 3.5]],
      setup: '三個輸入：$A = 1 + 2i$、$B = 7 + 2i$、$I = 4 + 3.5i$。小數點喺 <kbd class="kc">.</kbd>。',
      ans: '$C = (4,\\ 6)$',
      work: '驗算：$BC = 5$、$CA = 5$、$AB = 6$，內心 $= \\dfrac{5A + 5B + 6C}{16} = \\dfrac{(5 + 35 + 24,\\ 10 + 10 + 36)}{16} = (4,\\ 3.5)$。'
    }
  ];
  var exlist = document.getElementById('exlist'), curEx = null;

  // key-by-key table: what you press / what the screen shows
  function typeKeys(z) {
    var k = [], re = z.re, im = z.im;
    function digits(v) { String(v).split('').forEach(function (c) { k.push(c); }); }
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
  function exTable(res) {
    var ev = res.ev, rows = '';
    function isC(e) { return e.t === 'out' || e.t === 'end'; }
    function hasIm(e) { return e.key !== 'R' && Math.abs(e.z.im) > 1e-11; }
    function show(e) {
      if (e.t === 'in') return '<span class="num">' + e.v + '?</span>';
      if (e.t === 'err') return '<span class="num">Math ERROR</span>';
      return '<span class="num">' + esc(fmt(e.z.re)) + '</span>' + (hasIm(e) ? '　<small>（R⇔I）</small>' : '') + '　<small>（' + (e.t === 'out' ? 'Disp，' : '程式完，') + NAME[e.key] + (hasIm(e) ? ' 嘅 x' : '') + '）</small>';
    }
    function imRow(e) { return hasIm(e) ? keyRow(['SHIFT', 'EXE'], '<span class="num">' + esc(fmt(e.z.im)) + 'i</span>　<small>（' + NAME[e.key] + ' 嘅 y）</small>') : ''; }
    rows += keyRow(['Prog'], '（再撳放程式嗰個位）→ ' + show(ev[0]));
    for (var j = 0; j < ev.length - 1; j++) {
      var e = ev[j], nx = ev[j + 1];
      rows += keyRow(e.t === 'in' ? typeKeys(e.z).concat(['EXE']) : ['EXE'], show(nx));
      if (isC(nx)) rows += imRow(nx);
    }
    return '<div class="scroll"><table class="order keytbl"><thead><tr><th>你撳</th><th>螢幕顯示</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function examplesLoad() {
    var V = VERS[vi], list = V.rev ? EXAMPLES_REV : EXAMPLES;
    exlist.innerHTML = list.map(function (ex, i) {
      return '<article class="ex" data-i="' + i + '"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
        '<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
        '<div class="ex-btns"><button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
        '<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
        '<div class="ex-panel" id="exin' + i + '" hidden><p>' + ex.setup + '</p>' + exTable(runPts(ex.pts)) + '</div>' +
        '<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><p class="work">' + ex.work + '</p></div></div></article>';
    }).join('');
    tex(exlist);
  }
  exlist.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-p]'); if (!b) return;
    var panel = document.getElementById(b.getAttribute('aria-controls'));
    var open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
  });

  // ---------- try it ----------
  var VALS = ['-2', '1', '4', '-3', '2', '5'], VALSR = ['0', '0', '14', '0', '6', '4'];
  var gridEl = document.getElementById('grid'), tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  function renderGrid() {
    var rev = VERS[vi].rev, names = rev ? ['點 A', '點 B', '內心 I'] : ['第 1 點', '第 2 點', '第 3 點'], vv = rev ? VALSR : VALS;
    gridEl.innerHTML = [0, 1, 2].map(function (r) {
      return '<p class="grow-lab">' + names[r] + '</p><div class="grow g2">' + [0, 1].map(function (c) {
        var i = r * 2 + c, h = c ? 'y' : 'x';
        return '<label class="cell"><span class="gh">' + h + '<sub>' + (r + 1) + '</sub></span><input id="g' + i + '" data-i="' + i + '" value="' + esc(vv[i]) + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + names[r] + ' ' + h + '"></label>';
      }).join('') + '</div>';
    }).join('');
  }
  function computeTry() {
    var bad = false, v = [], rev = VERS[vi].rev, vv = rev ? VALSR : VALS;
    gridEl.querySelectorAll('input').forEach(function (el) {
      vv[+el.dataset.i] = el.value;
      var ok = true;
      try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
    var p = [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]]], V = VERS[vi], res = runPts(p);
    tryStep.load(res);
    if (rev) {
      if (res.err) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：A 同 B 重複，I 同 A 或 B 重複，或者 I 剛好喺以 AB 為直徑嘅圓上。</p></div>'; return; }
      var Cz = res.res.C, c2 = centres([p[0], p[1], [Cz.re, Cz.im]]);
      var h = '<div class="scroll"><table class="io"><thead><tr><th>項目</th><th>坐標</th></tr></thead><tbody><tr><td>第三個頂點 C</td><td>' + texStr(ptTex(Cz)) + '</td></tr>' +
        (c2 ? '<tr><td>驗算：△ABC 嘅內心</td><td>' + texStr(ptTex(c2.I)) + '</td></tr>' : '') + '</tbody></table></div>';
      var same = c2 && Math.abs(c2.I.re - p[2][0]) < 1e-7 * Math.max(1, Math.abs(p[2][0])) && Math.abs(c2.I.im - p[2][1]) < 1e-7 * Math.max(1, Math.abs(p[2][1]));
      h += same ? '<p class="note">驗算內心同你入嘅 I 一樣，呢個 I 真係可以做 △ABC 嘅內心。</p>' : '<p class="note">驗算內心同你入嘅 I 唔同：呢個 I 唔可能係以 A、B 做兩個頂點嘅三角形嘅內心（內心一定喺以 AB 為直徑嘅圓入面，而且唔喺 AB 上面）。</p>';
      tryRes.innerHTML = h; tex(tryRes); return;
    }
    var c = centres(p);
    if (res.err || !c) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：三點喺同一條直線上，或者有兩點重複，砌唔成三角形。</p></div>'; return; }
    var rows = ['O', 'I', 'G', 'H', 'R'].map(function (k) {
      var prog = V.outs.indexOf(k) >= 0, val = k === 'R' ? numTex(c.R.re) : ptTex(c[k]);
      return '<tr><td>' + NAME[k] + '</td><td>' + texStr(val) + '</td><td>' + (prog ? '程式出' : k === 'I' ? '呢個版本冇' : '自己計') + '</td></tr>';
    }).join('');
    var how = [];
    if (V.outs.indexOf('G') < 0) how.push('形心 $= \\left(\\tfrac{x_1 + x_2 + x_3}{3},\\ \\tfrac{y_1 + y_2 + y_3}{3}\\right)$');
    if (V.outs.indexOf('H') < 0) how.push('垂心 $= (x_1 + x_2 + x_3 - 2O_x,\\ y_1 + y_2 + y_3 - 2O_y)$');
    if (V.outs.indexOf('R') < 0) how.push('半徑 $= \\sqrt{(x_1 - O_x)^2 + (y_1 - O_y)^2}$');
    tryRes.innerHTML = '<div class="scroll"><table class="io"><thead><tr><th>心</th><th>坐標</th><th>點得</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (how.length ? '<p class="note">自己計：' + how.join('；') + '。</p>' : '');
    tex(tryRes);
  }
  gridEl.addEventListener('input', computeTry);
  document.getElementById('try').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'exe') tryStep.exe(); else tryStep.restart();
  });

  // ---------- links to the simulator follow the chosen version ----------
  (function () {
    function upd() { document.querySelectorAll('[data-sim]').forEach(function (a) { a.href = '/?p=tri-' + VERS[vi].id; }); }
    upd();
    document.addEventListener('click', function (e) { if (e.target.closest('[data-ver]')) setTimeout(upd, 0); if (e.target.closest('[data-sim]')) upd(); }, true);
  })();

  // ---------- tabs ----------
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.tabs a'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) tabLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + x.target.id); }); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section').forEach(function (s) { io.observe(s); });
  }
  renderVersion();
  tex(document.body);
})();

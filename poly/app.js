(function () {
  'use strict';

  // ---------- exact fractions (division outputs are rational) ----------
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function Q(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Error('div0');
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function qadd(a, b) { return Q(a.n * b.d + b.n * a.d, a.d * b.d); }
  function qsub(a, b) { return Q(a.n * b.d - b.n * a.d, a.d * b.d); }
  function qmul(a, b) { return Q(a.n * b.n, a.d * b.d); }
  function qdiv(a, b) { if (b.n === 0) throw new Error('div0'); return Q(a.n * b.d, a.d * b.n); }
  function qval(a) { return a.n / a.d; }

  // entry: integer, decimal, a/b, a┘b, with − or -
  function parseQ(src) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/┘|⌟/g, '/');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
    var parts = s.split('/');
    function dec(t) {
      var neg = t.charAt(0) === '-';
      t = t.replace(/^[+-]/, '');
      var k = t.indexOf('.');
      var f = k < 0 ? 0 : t.length - k - 1;
      var n = parseInt(t.replace('.', '') || '0', 10);
      return Q(neg ? -n : n, Math.pow(10, f));
    }
    var v = dec(parts[0]);
    if (parts.length === 2) v = qdiv(v, dec(parts[1]));
    return v;
  }

  // ---------- the program, statement by statement ----------
  // division: p = [x⁴, x³, x², x, const], d = [x², x, const]
  // d[0] ≠ 0: divide by a quadratic; d[0] = 0: divide by the linear d[1]x + d[2] (d[1] ≠ 0)
  function runDiv(p, d) {
    var ev = [];
    function inp(v, x) { ev.push({ t: 'in', v: v, x: x }); return x; }
    function out(x, lab) { ev.push({ t: 'out', x: x, lab: lab }); return x; }
    var A = inp('A', p[0]), B = inp('B', p[1]), C = inp('C', p[2]), D = inp('D', p[3]), X = inp('X', p[4]), Y = inp('Y', d[0]);
    var M = inp('M', d[1]);
    if (Y.n === 0) {
      Y = inp('Y', d[2]);
      var q3 = out(qdiv(A, M), '商式 x³ 係數');
      var l2 = out(qdiv(qsub(B, qmul(Y, q3)), M), '商式 x² 係數');
      var l1 = out(qdiv(qsub(C, qmul(Y, l2)), M), '商式 x 係數');
      var l0 = out(qdiv(qsub(D, qmul(Y, l1)), M), '商式常數項');
      var r = qsub(X, qmul(Y, l0));
      ev.push({ t: 'end', x: r, lab: '餘數' });
      return { ev: ev, q: [q3, l2, l1, l0], r: [r], linear: true };
    }
    A = qdiv(A, qmul(Y, Y));
    B = qsub(qdiv(B, Y), qmul(M, A));
    C = qdiv(qsub(C, qmul(M, B)), Y);
    var q2 = qmul(A, Y);
    Y = inp('Y', d[2]);
    out(q2, '商式 x² 係數');
    var q1 = out(B, '商式 x 係數');
    C = qsub(C, qmul(Y, A)); var q0 = out(C, '商式常數項');
    var r1 = out(qsub(qsub(D, qmul(M, C)), qmul(Y, B)), '餘式 x 係數');
    var r0 = qsub(X, qmul(Y, C));
    ev.push({ t: 'end', x: r0, lab: '餘式常數項' });
    return { ev: ev, q: [q2, q1, q0], r: [r1, r0], linear: false };
  }
  // equations, keyed as 0, a, b, c, d, 0, 0 (quadratic: d = 0, i.e. x(ax² + bx + c) = 0)
  // follows the program line by line: one real root r, then the quadratic left after dividing by (x − r)
  function runSolve(a, b, c, d, quad) {
    var ev = [];
    function inp(v, x) { ev.push({ t: 'in', v: v, x: x }); return x; }
    function out(x, lab) { ev.push({ t: 'out', x: x, lab: lab }); return x; }
    inp('A', 0); var B = inp('B', a), C = inp('C', b), D = inp('D', c), X = inp('X', d); inp('Y', 0); inp('M', 0);
    if (B === 0) throw new Error('math');
    var M = C * C - 3 * B * D;
    var A = C * C * C - 4.5 * B * (C * D - 3 * B * X);
    var Y = A * A - M * M * M, ans;
    if (Y >= 0) ans = C + Math.cbrt(A + Math.sqrt(Y)) + Math.cbrt(A - Math.sqrt(Y));
    else {
      var arg = A / Math.sqrt(M * M * M);
      if (arg > 1 || arg < -1) throw new Error('math');
      ans = C + 2 * Math.sqrt(M) * Math.cos(Math.acos(arg) / 3);
    }
    if (X === 0) ans = 0;
    Y = out(-ans / (3 * B), quad ? '根 x = 0（唔使理）' : '第 1 個根');
    C = out(-(C + B * Y) / (2 * B), quad ? '頂點 h' : 'h（唔使理）');
    D = out(D - B * C * (2 * Y + C), quad ? '頂點 k' : 'k（唔使理）');
    var t = -D / B, r1, r2;
    if (t < 0) { // COMP: √ of a negative number is Math ERROR, i.e. no more real roots
      ev.push({ t: 'merr', lab: quad ? '冇實根' : '冇其他實根' });
      return { ev: ev, r: quad ? null : Y, h: C, k: D, roots: quad ? [] : [Y], none: true };
    }
    r1 = C + Math.sqrt(t); r2 = 2 * C - r1;
    out(r1, quad ? '第 1 個根' : '第 2 個根');
    ev.push({ t: 'end', x: r2, lab: quad ? '第 2 個根' : '第 3 個根' });
    return { ev: ev, r: quad ? null : Y, h: C, k: D, roots: quad ? [r1, r2] : [Y, r1, r2] };
  }

  // ---------- calculator-style formatting ----------
  function minus(s) { return s.replace(/-/g, '−'); }
  function fmtQ(q) { return q.d === 1 ? minus(String(q.n)) : minus(q.n + '┘' + q.d); }
  function fmtF(x) {
    if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0; // rounding residue that should be 0
    var s = String(Number(x.toPrecision(10)));
    var m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
    if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
    return minus(s);
  }
  function fmt(x) { return typeof x === 'object' ? fmtQ(x) : fmtF(x); }
  function isC(x) { return x && typeof x === 'object' && 'im' in x; }

  // a decimal that is really a simple fraction
  function nearFrac(x) {
    for (var d = 1; d <= 60; d++) {
      var n = Math.round(x * d);
      if (Math.abs(x - n / d) < 1e-9 * Math.max(1, Math.abs(x))) return Q(n, d);
    }
    return null;
  }

  // ---------- program listing ----------
  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    '⇒': ['⇒', ['Prog', '▶', '1']], '=': ['=', ['Prog', '▶', '2']], '≠': ['≠', ['Prog', '▶', '3']], '>': ['>', ['Prog', '▶', '▶', '1']], '≥': ['≥', ['Prog', '▶', '▶', '2']],
    'Goto': ['Goto ', ['Prog', '▶', '▶', '▶', '1']], 'Lbl': ['Lbl ', ['Prog', '▶', '▶', '▶', '2']],
    'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
    'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']], 'M': ['M', ['ALPHA', 'M+']],
    '+': ['+', ['+']], '−': ['−', ['−']], '(−)': ['−', ['(−)']], '÷': ['÷', ['÷']],
    '(': ['(', ['(']], ')': [')', [')']], '.': ['.', ['.']],
    '²': ['²', ['x²']], '³': ['³', ['x³']],
    '√(': ['√(', ['√']], '³√(': ['³√(', ['SHIFT', 'x³']],
    'cos(': ['cos(', ['cos']], 'cos⁻¹(': ['cos⁻¹(', ['SHIFT', 'cos']],
    'Ans': ['Ans', ['Ans']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };

  function sp(s) { return s.split(' '); }
  function rep(l) { return l.length === 1 ? ['?', '→', l[0], ':'] : { rep: l }; }
  var STEPS = [
    { parts: [rep(['A', 'B', 'C', 'D', 'X', 'Y', 'M'])], tip: '七個輸入：被除式 x⁴、x³、x²、x、常數，跟住除式 x²、x 係數。' },
    { parts: [sp('Y = 0 ⇒ Goto 1 : A ÷ Y ² → A : B ÷ Y − M A → B :')], tip: '除式 x² 係數入 0，就跳去除一次式。² 係 x² 掣。' },
    { parts: [sp('( C − M B ) ÷ Y → C : A Y :'), rep(['Y']), sp('Ans ◢ B ◢')], tip: 'Ans 係右下角嗰粒 Ans 掣。◢ 後面唔使撳 EXE 加「:」。' },
    { parts: [sp('C − Y A → C ◢ D − M C − Y B ◢ X − Y C : Goto 9 :')], tip: '除二次式部分完。' },
    { parts: [sp('Lbl 1 : M = 0 ⇒ Goto 5 :'), rep(['Y']), sp('Y ÷ M → Y : A ÷ M ◢')], tip: '除式 x 係數都係 0，就跳去解方程。' },
    { parts: [sp('B ÷ M − Y Ans ◢ C ÷ M − Y Ans ◢ D ÷ M − Y Ans ◢')], tip: '三句一模一樣，淨係第一個字母 B、C、D 唔同。' },
    { parts: [sp('X − M Y Ans : Goto 9 : Lbl 5 : C ² − 3 B D → M :')], tip: '除一次式部分完，跟住係解方程。' },
    { parts: [sp('C ³ − 4 . 5 B ( C D − 3 B X → A : A ² − M ³ → Y :')], tip: '³ 係 x³ 掣。4.5B 同「(」之間唔使 ×，括號尾唔使閂。' },
    { parts: [sp('Y ≥ 0 ⇒ C + ³√( A + √( Y ) ) + ³√( A − √( Y → M :')], tip: '≥ 喺 Prog 第 3 頁。³√( 係 SHIFT x³。' },
    { parts: [sp('0 > Y ⇒ C + 2 √( M ) cos( cos⁻¹( A ÷ √( M ³ ) ) ÷ 3 → M :')], tip: 'cos⁻¹ 係 SHIFT cos。cos⁻¹( 後面要閂兩次括號，÷ 3 係喺 cos( 入面。' },
    { parts: [sp('X ≠ 0 ⇒ M : (−) Ans ÷ 3 B → Y ◢')], tip: '≠ 喺 Prog 第 2 頁。第二句開頭個負號用 (−) 掣，唔係減號。3B 會先計，即係 ÷ (3 × B)。' },
    { parts: [sp('(−) ( C + B Y ) ÷ 2 B → C ◢ D − B C ( 2 Y + C → D ◢')], tip: '第一句開頭係 (−) 掣，2B 會先計。呢兩句出頂點 h 同 k。' },
    { parts: [sp('C + √( (−) D ÷ B ◢ 2 C − Ans : Lbl 9')], tip: '√( 後面個負號用 (−) 掣。Lbl 9 後面唔使「:」。入完撳 MODE 1 返出去。' }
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

  window.PolyEngine = { Q: Q, parseQ: parseQ, runDiv: runDiv, runSolve: runSolve, fmt: fmt, nearFrac: nearFrac, STEPS: STEPS, STMTS: STMTS, TOTAL: TOTAL };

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
    return S.parts.map(function (p) { return p.rep ? (p.rep.length === 1 ? '' : repHTML(p.rep)) : '<div class="keys">' + p.map(grp).join('') + '</div>'; }).join('');
  }
  // single-letter rep groups are plain token lists already (rep() returns an array for one letter)
  STEPS.forEach(function (S) { S.parts = S.parts.map(function (p) { return p.rep && p.rep.length === 1 ? ['?', '→', p.rep[0], ':'] : p; }); });

  // ---------- steps list + focus mode ----------
  var KEY = 'poly287.steps';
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
  var PROMPT = { A: 'x⁴', B: 'x³', C: 'x²', D: 'x', X: '常數', Y: '除式 x²', M: '除式 x' };
  function frames(res, kind) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
    var seenY = false;
    res.ev.forEach(function (e) {
      var v = e.x === undefined ? '' : fmt(e.x);
      if (e.t === 'in') {
        var what;
        if (kind === 'cubic') what = { A: 'x⁴ 位（入 0）', B: 'a', C: 'b', D: 'c', X: 'd', Y: '除式 x² 位（入 0）', M: '除式 x 位（入 0 = 解方程）' }[e.v];
        else if (kind === 'quad') what = { A: 'x⁴ 位（入 0）', B: 'a', C: 'b', D: 'c', X: '常數位（入 0）', Y: '除式 x² 位（入 0）', M: '除式 x 位（入 0 = 解方程）' }[e.v];
        else if (e.v === 'Y' && seenY) what = '除式常數項';
        else what = (e.v === 'Y' || e.v === 'M' ? '' : '被除式 ') + PROMPT[e.v];
        if (e.v === 'Y') seenY = true;
        f.push({ top: e.v + '?', bot: v, hint: '輸入' + what + ' = ' + v + '，撳 EXE' });
      } else if (e.t === 'merr') {
        f.push({ top: '', bot: 'Math ERROR', err: true, hint: 'Math ERROR：' + e.lab + '（程式完）' });
      } else if (e.t === 'out') f.push({ top: '', bot: v, disp: true, hint: e.lab + ' = ' + v + '，撳 EXE 繼續' });
      else if (e.t === 'end') f.push({ top: 'Lbl 9', bot: v, hint: e.lab + ' = ' + v + '（程式完）' });
    });
    return f;
  }
  function Stepper(lcd, hint) { this.lcd = lcd; this.hint = hint; this.f = []; this.i = 0; }
  Stepper.prototype.load = function (res, kind) { this.f = frames(res, kind); this.i = 0; this.show(); };
  Stepper.prototype.show = function () {
    var fr = this.f[this.i]; if (!fr) return;
    this.lcd.querySelector('.lcd-top').textContent = fr.top;
    this.lcd.querySelector('.lcd-bot').textContent = fr.bot;
    this.lcd.querySelector('[data-ind="disp"]').classList.toggle('on', !!fr.disp);
    this.lcd.querySelector('.lcd-bot').classList.toggle('err', !!fr.err);
    if (this.hint) this.hint.textContent = (this.i + 1) + ' / ' + this.f.length + '：' + fr.hint;
  };
  Stepper.prototype.exe = function () { this.i = this.i < this.f.length - 1 ? this.i + 1 : 0; this.show(); };
  Stepper.prototype.restart = function () { this.i = 0; this.show(); };

  function qs(list) { return list.map(function (t) { return parseQ(t); }); }
  function runCase(ex) {
    if (ex.kind === 'div') { var p = qs(ex.p), d = qs(ex.d); return runDiv(p, d); }
    var c = ex.c.map(function (t) { return qval(parseQ(t)); });
    return ex.kind === 'quad' ? runSolve(c[0], c[1], c[2], 0, true) : runSolve(c[0], c[1], c[2], c[3], false);
  }

  // ---------- hero demo ----------
  (function () {
    var st = new Stepper(document.getElementById('heroLcd'), null);
    var cap = document.getElementById('heroCap');
    st.load(runCase({ kind: 'quad', c: ['1', '-4', '1'] }), 'quad');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function caption() { cap.textContent = st.i === st.f.length - 1 ? '頂點 (2, −3)，根 x = 2 ± √3' : 'y = x² − 4x + 1'; }
    if (reduce) { st.i = st.f.length - 1; st.show(); caption(); return; }
    var timer;
    function tick() { st.exe(); caption(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 850); }
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () { clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900); });
  })();

  // ---------- polynomial TeX ----------
  function qTex(q) { var a = Math.abs(q.n); return q.d === 1 ? String(a) : '\\frac{' + a + '}{' + q.d + '}'; }
  function polyTex(cs) { // cs: Q array, highest power first
    var deg = cs.length - 1, out = '';
    cs.forEach(function (c, i) {
      if (c.n === 0) return;
      var k = deg - i, neg = c.n < 0, one = Math.abs(c.n) === 1 && c.d === 1;
      var body = (one && k > 0 ? '' : qTex(c)) + (k > 0 ? 'x' : '') + (k > 1 ? '^{' + k + '}' : '');
      out += out === '' ? (neg ? '-' : '') + body : (neg ? ' - ' : ' + ') + body;
    });
    return out === '' ? '0' : out;
  }
  function rootTex(x) {
    if (isC(x)) return (Math.abs(x.re) < 1e-11 ? (x.im < 0 ? '-' : '') : numTex(x.re) + (x.im < 0 ? ' - ' : ' + ')) + (Math.abs(Math.abs(x.im) - 1) < 1e-12 ? '' : numTex(Math.abs(x.im))) + 'i';
    return numTex(x);
  }
  // x = h ± √m (m < 0: h ± √(−m) i), written in simplest surd form; '' if not worth it
  function surdTex(h, m) {
    var hq = nearFrac(h), mq = nearFrac(Math.abs(m));
    if (!hq || !mq || mq.n === 0) return '';
    var pq = mq.n * mq.d, sq = 1, t = pq;
    for (var f = 2; f * f <= t; f++) while (t % (f * f) === 0) { t /= f * f; sq *= f; }
    if (t === 1) return '';
    var co = Q(sq, mq.d), coT = (co.n === 1 && co.d === 1) ? '' : (co.d === 1 ? String(co.n) : '\\frac{' + co.n + '}{' + co.d + '}');
    var part = coT + '\\sqrt{' + t + '}' + (m < 0 ? '\\,i' : '');
    return 'x = ' + (hq.n === 0 ? '\\pm ' : (hq.n < 0 ? '-' : '') + qTex(hq) + ' \\pm ') + part;
  }
  function numTex(x) {
    if (Math.abs(x) < 1e-11) x = 0;
    var q = nearFrac(x);
    if (q) return (q.n < 0 ? '-' : '') + qTex(q);
    return fmtF(x).replace('−', '-');
  }

  // ---------- examples ----------
  var EXAMPLES = [
    {
      kind: 'div', tag: '三次除一次',
      en: 'Find the quotient and the remainder when $2x^3 - 3x^2 + 4x - 5$ is divided by $x - 2$.',
      zh: '求 $2x^3 - 3x^2 + 4x - 5$ 除以 $x - 2$ 的商式及餘數。',
      p: ['0', '2', '-3', '4', '-5'], d: ['0', '1', '-2'],
      setup: '被除式係三次，$x^4$ 位入 $0$：入 $0,\\ 2,\\ -3,\\ 4,\\ -5$；除式冇 $x^2$，入 $0,\\ 1,\\ -2$。',
      ans: '商式 $= 2x^2 + x + 6$，餘數 $= 7$。',
      work: '計數機出 $0,\\ 2,\\ 1,\\ 6$（商式 $x^3,\\ x^2,\\ x$、常數），最後 $7$ 係餘數。第一個 $0$ 係因為被除式得三次。'
    },
    {
      kind: 'div', tag: '四次除一次，出分數',
      en: 'Find the quotient and the remainder when $x^4 - 3x^3 + 2x - 1$ is divided by $2x + 1$.',
      zh: '求 $x^4 - 3x^3 + 2x - 1$ 除以 $2x + 1$ 的商式及餘數。',
      p: ['1', '-3', '0', '2', '-1'], d: ['0', '2', '1'],
      setup: '冇 $x^2$ 項入 $0$：被除式入 $1,\\ -3,\\ 0,\\ 2,\\ -1$；除式入 $0,\\ 2,\\ 1$。',
      ans: '商式 $= \\frac{1}{2}x^3 - \\frac{7}{4}x^2 + \\frac{7}{8}x + \\frac{9}{16}$，餘數 $= -\\frac{25}{16}$。',
      work: '計數機出 $1\\lrcorner 2,\\ -7\\lrcorner 4,\\ 7\\lrcorner 8,\\ 9\\lrcorner 16$，最後 $-25\\lrcorner 16$。可以用餘式定理對：$f(-\\frac{1}{2}) = -\\frac{25}{16}$。'
    },
    {
      kind: 'div', tag: '四次除二次',
      en: 'Find the quotient and the remainder when $2x^4 + 5x^3 - 2x^2 + 3x - 7$ is divided by $x^2 - 2x + 1$.',
      zh: '求 $2x^4 + 5x^3 - 2x^2 + 3x - 7$ 除以 $x^2 - 2x + 1$ 的商式及餘式。',
      p: ['2', '5', '-2', '3', '-7'], d: ['1', '-2', '1'],
      setup: '被除式入 $2,\\ 5,\\ -2,\\ 3,\\ -7$；除式入 $1,\\ -2,\\ 1$。',
      ans: '商式 $= 2x^2 + 9x + 14$，餘式 $= 22x - 21$。',
      work: '計數機順序出 $2,\\ 9,\\ 14$（商式）同 $22,\\ -21$（餘式）。'
    },
    {
      kind: 'quad', tag: '二次函數頂點',
      en: 'Let $f(x) = 2x^2 - 8x + 5$. Find the coordinates of the vertex of the graph of $y = f(x)$.',
      zh: '設 $f(x) = 2x^2 - 8x + 5$。求 $y = f(x)$ 的圖像的頂點的坐標。',
      c: ['2', '-8', '5'],
      setup: '當佢係 $x(2x^2 - 8x + 5)$：入 $0,\\ 2,\\ -8,\\ 5,\\ 0,\\ 0,\\ 0$。頭一個 $0$ 係 $x^4$ 位，第五個 $0$ 係常數位，最後兩個 $0$ 代表解方程。',
      ans: '頂點 $= (2,\\ -3)$',
      work: '計數機出 $0,\\ 2,\\ -3,\\ 3.224744871,\\ 0.7752551286$。第一個 $0$ 唔使理；$2$ 同 $-3$ 就係頂點，最後兩個係 $f(x) = 0$ 嘅根 $2 \\pm \\frac{\\sqrt{6}}{2}$。'
    },
    {
      kind: 'quad', tag: '冇實根',
      en: 'Show that the equation $x^2 - 4x + 13 = 0$ has no real roots.',
      zh: '證明方程 $x^2 - 4x + 13 = 0$ 沒有實根。',
      c: ['1', '-4', '13'],
      setup: '入 $0,\\ 1,\\ -4,\\ 13,\\ 0,\\ 0,\\ 0$。',
      ans: '$\\Delta = (-4)^2 - 4(1)(13) = -36 < 0$，所以冇實根。',
      work: '計數機出 $0,\\ 2,\\ 9$（頂點 $(2,\\ 9)$），跟住出 Math ERROR，即係冇實根。$a > 0$ 而頂點喺 $x$ 軸上面，條拋物線唔會掂到 $x$ 軸。'
    },
    {
      kind: 'cubic', tag: '三次方程三個實根',
      en: 'Solve the equation $2x^3 - x^2 - 72x + 36 = 0$.',
      zh: '解方程 $2x^3 - x^2 - 72x + 36 = 0$。',
      c: ['2', '-1', '-72', '36'],
      setup: '入 $0,\\ 2,\\ -1,\\ -72,\\ 36,\\ 0,\\ 0$：頭一個 $0$ 係 $x^4$ 位，最後兩個 $0$ 係除式 $x^2$、$x$ 位，代表解方程。',
      ans: '$x = -6,\\ \\frac{1}{2}$ 或 $6$。',
      work: '計數機出 $-6,\\ 3.25,\\ -15.125,\\ 6,\\ 0.5$。第 2、3 個數唔使理，根係第 1、4、5 個。'
    },
    {
      kind: 'cubic', tag: '得一個實根',
      en: 'Solve $3x^3 - 5x^2 + x - 4 = 0$, giving the real root correct to 3 significant figures.',
      zh: '解 $3x^3 - 5x^2 + x - 4 = 0$，實根答案準確至三位有效數字。',
      c: ['3', '-5', '1', '-4'],
      setup: '入 $0,\\ 3,\\ -5,\\ 1,\\ -4,\\ 0,\\ 0$。',
      ans: '$x \\approx 1.87$',
      work: '第一個數 $1.86977421$ 就係實根。跟住出兩個數（唔使理），之後 Math ERROR，即係冇其他實根。'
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
    var ex = EXAMPLES[i];
    var st = new Stepper(art.querySelector('.lcd'), art.querySelector('.step-hint'));
    st.load(runCase(ex), ex.kind);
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
  var tmode = 'div';
  var VALS = { div: ['0', '2', '-3', '4', '-5', '0', '1', '-2'], quad: ['1', '-4', '1'], cubic: ['1', '-6', '11', '-6'] };
  var HEADS = { div: ['x⁴', 'x³', 'x²', 'x', '常數', 'x²', 'x', '常數'], quad: ['a', 'b', 'c'], cubic: ['x³', 'x²', 'x', '常數'] };
  var gridEl = document.getElementById('grid'), tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  function cell(i, v, h) {
    return '<label class="cell"><span class="gh">' + h + '</span><input id="g' + i + '" data-i="' + i + '" value="' + esc(v) + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + h + ' 係數"></label>';
  }
  function renderGrid() {
    var v = VALS[tmode], h = HEADS[tmode];
    if (tmode === 'div') {
      gridEl.innerHTML = '<p class="grow-lab">被除式</p><div class="grow g5">' + [0, 1, 2, 3, 4].map(function (i) { return cell(i, v[i], h[i]); }).join('') + '</div>' +
        '<p class="grow-lab">除式</p><div class="grow g3">' + [5, 6, 7].map(function (i) { return cell(i, v[i], h[i]); }).join('') + '</div>';
    } else if (tmode === 'quad') {
      gridEl.innerHTML = '<p class="grow-lab">$y = ax^2 + bx + c$（或者 $ax^2 + bx + c = 0$）</p><div class="grow g3">' + [0, 1, 2].map(function (i) { return cell(i, v[i], h[i]); }).join('') + '</div>';
      tex(gridEl);
    } else {
      gridEl.innerHTML = '<p class="grow-lab">方程 $ax^3 + bx^2 + cx + d = 0$</p><div class="grow g4">' + [0, 1, 2, 3].map(function (i) { return cell(i, v[i], h[i]); }).join('') + '</div>';
      tex(gridEl);
    }
  }
  function computeTry() {
    var v = VALS[tmode], bad = false, qv = [];
    gridEl.querySelectorAll('input').forEach(function (el) {
      v[+el.dataset.i] = el.value;
      var ok = true;
      try { qv[+el.dataset.i] = parseQ(el.value); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
    var res, h = '';
    if (tmode === 'div') {
      if (qv[5].n === 0 && qv[6].n === 0) { tryRes.innerHTML = '<p class="err-msg">除式 x² 同 x 係數唔可以同時係 0：喺計數機咁入會變咗解方程。</p>'; return; }
      res = runDiv(qv.slice(0, 5), qv.slice(5));
      tryStep.load(res, 'div');
      h = '<div class="res-big"><p>商式 ' + texStr(polyTex(res.q)) + '</p><p>' + (res.linear ? '餘數 ' : '餘式 ') + texStr(polyTex(res.r)) + '</p></div>' +
        '<div class="scroll"><table class="io"><thead><tr><th>次序</th><th>計數機出</th><th>意思</th></tr></thead><tbody>' +
        res.ev.filter(function (e) { return e.t !== 'in'; }).map(function (e, k) { return '<tr><td>' + (k + 1) + '</td><td class="num">' + esc(fmt(e.x)) + '</td><td>' + e.lab + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    } else {
      var c = qv.map(qval), quad = tmode === 'quad';
      if (c[0] === 0) { tryRes.innerHTML = '<p class="err-msg">' + (quad ? '$a$ 唔可以係 0，咁就唔係二次式。' : '$x^3$ 係數唔可以係 0。二次方程揀「解二次方程／頂點」。') + '</p>'; tex(tryRes); return; }
      try { res = quad ? runSolve(c[0], c[1], c[2], 0, true) : runSolve(c[0], c[1], c[2], c[3], false); } catch (e) { tryRes.innerHTML = '<p class="err-msg">計到 Math ERROR。試吓將係數變返整數（成條乘分母）再入。</p>'; return; }
      tryStep.load(res, tmode);
      var surd = quad && !res.none ? surdTex(res.h, -res.k / c[0]) : '';
      h = '<div class="res-big">' + (quad ? '<p>頂點 ' + texStr('(' + rootTex(res.h) + ',\\ ' + rootTex(res.k) + ')') + '</p>' : '') +
        '<p>' + (quad ? (res.none ? '冇實根' : '兩個根：') : (res.none ? '得一個實根：' : '三個實根：')) + res.roots.map(function (x) { return texStr('x = ' + rootTex(x)); }).join('，') + '</p>' + (surd ? '<p>即係 ' + texStr(surd) + '</p>' : '') + '</div>' +
        '<div class="scroll"><table class="io"><thead><tr><th>次序</th><th>計數機出</th><th>意思</th></tr></thead><tbody>' +
        res.ev.filter(function (e) { return e.t !== 'in'; }).map(function (e, k) {
          var v = e.t === 'merr' ? 'Math ERROR' : fmt(e.x);
          return '<tr><td>' + (k + 1) + '</td><td class="num">' + esc(v) + '</td><td>' + e.lab + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';
    }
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

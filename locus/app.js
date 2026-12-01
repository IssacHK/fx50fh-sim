/* Engine: mirrors the 155-step fx-50FH II locus program statement by statement. */
(function (root) {
  'use strict';

  function runProgram(inp) {
    var M = inp.M, A = inp.A, B = inp.B, C = inp.C, D = inp.D, X = inp.X, Y = inp.Y;
    var ev = [];
    ev.push({ t: 'in', v: 'M', x: M }, { t: 'in', v: 'A', x: A }, { t: 'in', v: 'B', x: B },
      { t: 'in', v: 'C', x: C }, { t: 'in', v: 'D', x: D });
    var res = { ev: ev, lines: [], err: false, mode: M === 0 ? 'pt' : 'ln', par: false };

    if (M === 0) {
      var den = D - B;
      if (den === 0) { ev.push({ t: 'err' }); res.err = true; return res; }
      var m = (A - C) / den;
      ev.push({ t: 'out', x: m, lab: '斜率 m' });
      var c = (B + D - m * (A + C)) / 2;
      ev.push({ t: 'end', x: c, lab: 'y 截距 c' });
      res.lines.push({ m: m, c: c });
      return res;
    }

    ev.push({ t: 'in', v: 'X', x: X }, { t: 'in', v: 'Y', x: Y });
    var s = D * D + X * X;
    if (s === 0) { ev.push({ t: 'err' }); res.err = true; return res; }
    var mu = Math.sqrt((A * A + B * B) / s);
    var par = Math.abs(A * X - B * D) <= 1e-12 * Math.max(1, Math.abs(A * X), Math.abs(B * D));
    res.par = par;
    if (par) {
      if (X === 0) { ev.push({ t: 'err' }); res.err = true; return res; }
      mu = -B / X;
    }
    var k = 0;
    for (;;) {
      mu = -mu; k++;
      var d = B + mu * X;
      if (Math.abs(d) <= 1e-10 * Math.max(1, Math.abs(B), Math.abs(mu * X))) {
        ev.push({ t: 'err' }); res.err = true; return res;
      }
      var mm = -(A + mu * D) / d, cc = -(C + mu * Y) / d;
      var pre = par ? '' : ('第 ' + k + ' 條：');
      ev.push({ t: 'out', x: mm, lab: pre + '斜率 m' }, { t: 'out', x: cc, lab: pre + 'y 截距 c' });
      res.lines.push({ m: mm, c: cc });
      if (par) break;
      if (mu < 0) continue;
      break;
    }
    ev.push({ t: 'done' });
    return res;
  }

  function toFrac(x) {
    if (!isFinite(x)) return null;
    if (Object.is(x, -0)) x = 0;
    var sg = x < 0 ? -1 : 1, ax = Math.abs(x);
    var h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = ax;
    for (var i = 0; i < 40; i++) {
      var a = Math.floor(b);
      var h2 = a * h1 + h0, k2 = a * k1 + k0;
      if (k2 > 10000) break;
      h0 = h1; h1 = h2; k0 = k1; k1 = k2;
      if (Math.abs(ax - h1 / k1) <= 1e-9 * Math.max(1, ax)) return { p: sg * h1, q: k1 };
      var r = b - a;
      if (r < 1e-15) break;
      b = 1 / r;
    }
    return null;
  }

  function trimDec(x, sig) {
    var s = Number(x.toPrecision(sig)).toString();
    if (s.indexOf('e') >= 0) {
      var parts = Number(x).toExponential(sig - 1).split('e');
      return String(Number(parts[0])) + '×10^' + Number(parts[1]);
    }
    return s;
  }

  function lcd(x) {
    if (Object.is(x, -0)) x = 0;
    var f = toFrac(x);
    var s;
    if (f) s = f.q === 1 ? String(f.p) : (f.p < 0 ? '-' : '') + Math.abs(f.p) + '⌟' + f.q;
    else s = trimDec(x, 10);
    return s.replace(/-/g, '−');
  }

  function texNum(x) {
    if (Object.is(x, -0)) x = 0;
    var f = toFrac(x);
    if (f) {
      if (f.q === 1) return String(f.p);
      return (f.p < 0 ? '-' : '') + '\\frac{' + Math.abs(f.p) + '}{' + f.q + '}';
    }
    var s = trimDec(x, 6);
    if (s.indexOf('×10^') >= 0) { var p = s.split('×10^'); s = p[0] + '\\times 10^{' + p[1] + '}'; }
    return s;
  }

  function isZero(x) { return Math.abs(x) < 1e-12; }

  function slopeForm(m, c) {
    var s = 'y = ';
    var hasX = !isZero(m);
    if (hasX) {
      var f = toFrac(m);
      if (f && Math.abs(f.p) === 1 && f.q === 1) s += (f.p < 0 ? '-' : '') + 'x';
      else s += texNum(m) + 'x';
    }
    if (!hasX) s += texNum(c);
    else if (!isZero(c)) {
      var t = texNum(c);
      s += t.charAt(0) === '-' ? ' - ' + t.slice(1) : ' + ' + t;
    }
    return s;
  }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }

  function generalForm(m, c) {
    var fm = toFrac(m), fc = toFrac(c);
    if (!fm || !fc) return null;
    var L = fm.q * fc.q / gcd(fm.q, fc.q);
    var a = fm.p * L / fm.q, b = -L, k = fc.p * L / fc.q;
    var g = gcd(gcd(a, b), k) || 1;
    a /= g; b /= g; k /= g;
    if (a < 0 || (a === 0 && b < 0)) { a = -a; b = -b; k = -k; }
    function term(co, v, first) {
      if (co === 0) return '';
      var mag = Math.abs(co);
      var body = (v && mag === 1) ? v : mag + v;
      if (first) return (co < 0 ? '-' : '') + body;
      return ' ' + (co < 0 ? '-' : '+') + ' ' + body;
    }
    var out = '';
    out += term(a, 'x', out === '');
    out += term(b, 'y', out === '');
    out += term(k, '', out === '');
    return out + ' = 0';
  }

  function parseNum(str) {
    if (str == null) return NaN;
    var s = String(str).trim().replace(/−/g, '-').replace(/\s+/g, '');
    if (s === '') return NaN;
    var neg = false;
    if (s.charAt(0) === '-') { neg = true; s = s.slice(1); }
    var v;
    var mr = s.match(/^(\d*\.?\d*)?(?:√|sqrt)\(?(\d*\.?\d+)\)?$/);
    if (mr) {
      var co = mr[1] === undefined || mr[1] === '' ? 1 : Number(mr[1]);
      v = co * Math.sqrt(Number(mr[2]));
    } else if (s.indexOf('/') >= 0) {
      var p = s.split('/');
      if (p.length !== 2) return NaN;
      v = Number(p[0]) / Number(p[1]);
    } else v = Number(s);
    if (!isFinite(v)) return NaN;
    return neg ? -v : v;
  }

  root.LocusEngine = { runProgram: runProgram, lcd: lcd, texNum: texNum, slopeForm: slopeForm, generalForm: generalForm, parseNum: parseNum };
})(window);

(function () {
  'use strict';
  var E = window.LocusEngine;

  // ---------- keys & tokens ----------
  var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  var KTITLE = { '▶': '方向掣向右（REPLAY 右）', '◀': '方向掣向左', '(−)': '負號鍵', '−': '減號鍵', '°′″': '度分秒鍵', 'a b/c': '分數鍵' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function kc(k) {
    var cls = 'kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '');
    var t = KTITLE[k] ? ' title="' + KTITLE[k] + '"' : '';
    return '<kbd class="' + cls + '"' + t + '>' + esc(k) + '</kbd>';
  }

  var TOK = {
    'Norm': ['Norm ', ['SHIFT', 'MODE', '▶', '3']],
    '?': ['?', ['Prog', '1']],
    '→': ['→', ['Prog', '2']],
    ':': [':', ['EXE']],
    '◢': ['◢', ['Prog', '4']],
    '⇒': ['⇒', ['Prog', '▶', '1']],
    '=': ['=', ['Prog', '▶', '2']],
    '>': ['>', ['Prog', '▶', '▶', '1']],
    'Goto': ['Goto ', ['Prog', '▶', '▶', '▶', '1']],
    'Lbl': ['Lbl ', ['Prog', '▶', '▶', '▶', '2']],
    'A': ['A', ['ALPHA', '(−)']],
    'B': ['B', ['ALPHA', '°′″']],
    'C': ['C', ['ALPHA', 'hyp']],
    'D': ['D', ['ALPHA', 'sin']],
    'X': ['X', ['ALPHA', ')']],
    'Y': ['Y', ['ALPHA', ',']],
    'M': ['M', ['ALPHA', 'M+']],
    '√(': ['√(', ['√']],
    '(': ['(', ['(']],
    ')': [')', [')']],
    '²': ['²', ['x²']],
    '+': ['+', ['+']],
    '−': ['−', ['−']],
    '÷': ['÷', ['÷']],
    'neg': ['−', ['(−)']],
    '⌟': ['⌟', ['a b/c']],
    'Ans': ['Ans', ['Ans']]
  };
  '0123456789'.split('').forEach(function (d) { TOK[d] = [d, [d]]; });

  function sp(s) { return s.split(' '); }
  function rep(letters) { return { rep: letters }; }
  var STEPS = [
    { parts: [sp('Norm 1 :'), rep(['M', 'A', 'B', 'C', 'D'])],
      tip: 'Norm：撳 ' + kc('SHIFT') + kc('MODE') + '，撳 ' + kc('▶') + ' 去下一版，揀 ' + kc('3') + '，佢問 1 定 2 就撳 ' + kc('1') + '。跟住 5 句 ?→□: 都係同一組鍵，每次換個字母。' },
    { parts: [sp('M = 0 ⇒ Goto 1 :')],
      tip: '「=」同「⇒」喺 ' + kc('Prog') + ' 選單第二版（撳一下 ' + kc('▶') + '），Goto 喺第四版（撳三下 ' + kc('▶') + '）。' },
    { parts: [rep(['X', 'Y'])], tip: '同第 1 組一樣，字母換做 X、Y。' },
    { parts: [sp('√( ( A ² + B ² ) ÷ ( D ² + X ² → M :')],
      tip: '撳 ' + kc('√') + ' 會出「√(」，再撳一次 ' + kc('(') + '，畫面要見到「√((」。尾嗰兩個「)」唔使打，「→」會自動收。' },
    { parts: [sp('A X = B D ⇒ neg B ÷ X → M :')],
      tip: '「−B」嘅負號要撳 ' + kc('(−)') + '，唔係減號。AX、BD 中間唔使打 ×。' },
    { parts: [sp('Lbl 2 : neg M → M :')],
      tip: 'Lbl 喺 ' + kc('Prog') + ' 選單第四版。−M 嘅負號用 ' + kc('(−)') + '。' },
    { parts: [sp('neg ( A + M D ) ⌟ ( B + M X ◢')],
      tip: '「⌟」係 ' + kc('a b/c') + ' 鍵，當除號用，答案會出分數。尾嗰個「)」唔使打；「◢」後面唔使再打「:」。' },
    { parts: [sp('neg ( C + M Y ) ⌟ ( B + M X ◢')], tip: '同上一組一樣，只係 A、D 換做 C、Y。' },
    { parts: [sp('A X = B D ⇒ Goto 9 : 0 > M ⇒ Goto 2 :')],
      tip: '「>」喺 ' + kc('Prog') + ' 選單第三版（撳兩下 ' + kc('▶') + '）。' },
    { parts: [sp('Goto 9 : Lbl 1 :')] },
    { parts: [sp('( A − C ) ⌟ ( D − B ◢')], tip: '括號入面係減號 ' + kc('−') + '，唔係 ' + kc('(−)') + '。' },
    { parts: [sp('( B + D − Ans ( A + C ) ) ⌟ 2 : Lbl 9')],
      tip: kc('Ans') + ' 係右下角嗰粒，前面兩個「)」都要打。Lbl 9 後面唔使「:」。入完撳 ' + kc('MODE') + kc('1') + ' 返出去。' }
  ];

  function codeOf(toks) {
    return toks.map(function (k) { return TOK[k][0]; }).join('').replace(/ :/g, ':').replace(/:(?=\S)/g, ': ');
  }
  STEPS.forEach(function (S) {
    S.toks = [];
    S.parts.forEach(function (p) {
      if (p.rep) p.rep.forEach(function (l) { S.toks.push('?', '→', l, ':'); });
      else S.toks = S.toks.concat(p);
    });
    S.code = codeOf(S.toks);
    S.bytes = S.toks.length;
  });
  var TOTAL = STEPS.reduce(function (a, S) { return a + S.bytes; }, 0);

  // one statement per line, for the listing and the simulator copy
  var STMTS = [];
  (function () {
    var cur = [];
    STEPS.forEach(function (S) {
      S.toks.forEach(function (k) {
        cur.push(k);
        if (k === ':' || k === '◢') { STMTS.push(codeOf(cur).trim()); cur = []; }
      });
    });
    if (cur.length) STMTS.push(codeOf(cur).trim());
  })();

  var LETKEY = { M: 'M+', A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };
  function grp(k) {
    return '<span class="grp"><span class="glab">' + esc(TOK[k][0].trim()) + '</span><span class="kseq">' +
      TOK[k][1].map(kc).join('') + '</span></span>';
  }
  function repHTML(letters) {
    var g = grp('?') + grp('→') +
      '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
    var ls = letters.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('');
    return '<div class="rep"><p class="rep-note">同一組鍵撳 ' + letters.length + ' 次，字母順序係 ' + letters.join('、') +
      '</p><div class="keys">' + g + '</div><div class="letters">' + ls + '</div></div>';
  }
  function stepKeysHTML(S) {
    return S.parts.map(function (p) {
      return p.rep ? repHTML(p.rep) : '<div class="keys">' + p.map(grp).join('') + '</div>';
    }).join('');
  }

  // ---------- persistence ----------
  var KEY = 'locus155.steps';
  var done = STEPS.map(function () { return false; });
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(saved) && saved.length === STEPS.length) done = saved.map(Boolean); } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } }

  // ---------- keymap & symbols ----------
  document.getElementById('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'].map(function (l) {
    return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>';
  }).join('');

  var SYMS = [
    ['?', ['Prog', '1'], '叫你輸入數字'],
    ['→', ['Prog', '2'], '將數存入字母'],
    [':', ['EXE'], '分隔每一句'],
    ['◢', ['Prog', '4'], '停低顯示答案（Disp）'],
    ['⇒', ['Prog', '▶', '1'], '條件成立先做後面嗰一句'],
    ['=', ['Prog', '▶', '2'], '比較係咪相等'],
    ['>', ['Prog', '▶', '▶', '1'], '比較大細'],
    ['Goto', ['Prog', '▶', '▶', '▶', '1'], '跳去某個 Lbl'],
    ['Lbl', ['Prog', '▶', '▶', '▶', '2'], '標記一個位置'],
    ['Norm', ['SHIFT', 'MODE', '▶', '3'], '正常顯示（之後撳 1）'],
    ['⌟', ['a b/c'], '當除號用，答案出分數']
  ];
  document.getElementById('symtable').innerHTML = SYMS.map(function (r) {
    return '<tr><td>' + esc(r[0]) + '</td><td>' + r[1].map(kc).join('') + '</td><td>' + r[2] + '</td></tr>';
  }).join('');

  // ---------- steps list ----------
  var linesEl = document.getElementById('lines');
  linesEl.innerHTML = STEPS.map(function (S, i) {
    return '<li class="line" data-i="' + i + '">' +
      '<label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
      '<div class="line-body"><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
      stepKeysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
  }).join('');
  document.getElementById('fullListing').textContent = STMTS.join('\n');

  function refreshProgress() {
    var n = 0, b = 0;
    STEPS.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
    linesEl.querySelectorAll('.line').forEach(function (li, i) {
      li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i];
    });
    document.getElementById('progBar').style.width = (100 * b / TOTAL) + '%';
    document.getElementById('progText').textContent = n === STEPS.length
      ? '全部 ' + STEPS.length + ' 組入晒，共 ' + TOTAL + ' 步。去「點用」試一次。'
      : n + ' / ' + STEPS.length + ' 組，' + b + ' / ' + TOTAL + ' 步';
  }
  linesEl.addEventListener('change', function (e) {
    var li = e.target.closest('.line'); if (!li) return;
    done[+li.dataset.i] = e.target.checked; save(); refreshProgress();
  });
  linesEl.addEventListener('click', function (e) {
    if (e.target.closest('.tick')) return;
    var li = e.target.closest('.line'); if (!li) return;
    var i = +li.dataset.i; done[i] = !done[i]; save(); refreshProgress();
  });
  document.getElementById('resetProg').addEventListener('click', function () {
    done = STEPS.map(function () { return false; }); save(); refreshProgress();
  });
  refreshProgress();

  // ---------- focus mode ----------
  var focus = document.getElementById('focus');
  var cur = 0, lastFocus = null;
  function renderFocus() {
    var S = STEPS[cur];
    var before = 0; for (var i = 0; i < cur; i++) before += STEPS[i].bytes;
    document.getElementById('focusTitle').textContent = '第 ' + (cur + 1) + ' / ' + STEPS.length + ' 組';
    document.getElementById('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + TOTAL + ' 步';
    document.getElementById('focusBar').style.width = (100 * before / TOTAL) + '%';
    document.getElementById('focusCode').textContent = S.code;
    document.getElementById('focusKeys').innerHTML = stepKeysHTML(S);
    document.getElementById('focusTip').innerHTML = S.tip || '';
    document.getElementById('focusPrev').disabled = cur === 0;
    document.getElementById('focusNext').textContent = cur === STEPS.length - 1 ? '入咗，完成' : '入咗，下一組';
  }
  function openFocus() {
    lastFocus = document.activeElement;
    cur = done.indexOf(false); if (cur < 0) cur = 0;
    focus.hidden = false; document.body.style.overflow = 'hidden';
    renderFocus(); document.getElementById('focusNext').focus();
  }
  function closeFocus() {
    focus.hidden = true; document.body.style.overflow = '';
    refreshProgress();
    var li = linesEl.querySelector('[data-i="' + cur + '"]');
    if (li) li.scrollIntoView({ block: 'center' });
    if (lastFocus) lastFocus.focus();
  }
  document.getElementById('openFocus').addEventListener('click', openFocus);
  document.getElementById('closeFocus').addEventListener('click', closeFocus);
  document.getElementById('focusPrev').addEventListener('click', function () { if (cur > 0) { cur--; renderFocus(); } });
  document.getElementById('focusNext').addEventListener('click', function () {
    done[cur] = true; save();
    if (cur < STEPS.length - 1) { cur++; renderFocus(); }
    else { closeFocus(); document.getElementById('use').scrollIntoView(); }
  });
  document.addEventListener('keydown', function (e) {
    if (focus.hidden) return;
    if (e.key === 'Escape') closeFocus();
    else if (e.key === 'ArrowRight') document.getElementById('focusNext').click();
    else if (e.key === 'ArrowLeft') document.getElementById('focusPrev').click();
  });

  // ---------- LCD stepper ----------
  function framesFor(res) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
    res.ev.forEach(function (e) {
      if (e.t === 'in') f.push({ top: e.v + '?', bot: E.lcd(e.x), hint: '輸入 ' + e.v + ' = ' + E.lcd(e.x) + '，撳 EXE' });
      else if (e.t === 'out') f.push({ top: '', bot: E.lcd(e.x), disp: true, hint: e.lab + '，撳 EXE 睇下一個' });
      else if (e.t === 'end') f.push({ top: 'Lbl 9', bot: E.lcd(e.x), hint: e.lab + '（程式完，頂行顯示 Lbl 9）' });
      else if (e.t === 'done') f.push({ top: 'Lbl 9', bot: '一個唔關事嘅數', dim: true, hint: '程式完：頂行顯示 Lbl 9，下面嗰個數唔係答案，唔使理' });
      else if (e.t === 'err') {
        if (res.mode === 'pt') f.push({ top: '', bot: 'Math ERROR', err: true, hint: 'Math ERROR：兩點 y 坐標一樣，答案係直企線 x = k，要自己計' });
        else f.push({ top: '', bot: 'Math ERROR', err: true, hint: res.par ? 'Math ERROR：兩條都係直企線，中間嗰條要自己計' : 'Math ERROR：有一條角平分線係直企線 x = h，要自己計（另一條係 y = k，(h, k) 係兩線交點）' });
      }
    });
    return f;
  }
  function Stepper(lcdEl, hintEl) { this.lcd = lcdEl; this.hint = hintEl; this.frames = []; this.i = 0; }
  Stepper.prototype.load = function (res) { this.frames = framesFor(res); this.i = 0; this.show(); };
  Stepper.prototype.show = function () {
    var fr = this.frames[this.i]; if (!fr) return;
    this.lcd.querySelector('.lcd-top').textContent = fr.top;
    var bot = this.lcd.querySelector('.lcd-bot');
    bot.textContent = fr.bot;
    bot.classList.toggle('err', !!fr.err);
    bot.classList.toggle('dim', !!fr.dim);
    this.lcd.querySelector('[data-ind="disp"]').classList.toggle('on', !!fr.disp);
    if (this.hint) this.hint.textContent = (this.i + 1) + ' / ' + this.frames.length + '：' + fr.hint;
  };
  Stepper.prototype.exe = function () { this.i = this.i < this.frames.length - 1 ? this.i + 1 : 0; this.show(); };
  Stepper.prototype.restart = function () { this.i = 0; this.show(); };

  // ---------- hero demo ----------
  (function heroDemo() {
    var st = new Stepper(document.getElementById('heroLcd'), null);
    st.load(E.runProgram({ M: 1, A: 1, B: 0, C: 0, D: 3, X: 4, Y: -12 }));
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { st.i = 8; st.show(); return; }
    var timer = null;
    function tick() { st.exe(); timer = setTimeout(tick, st.i === 0 ? 1800 : (st.frames[st.i].disp ? 1500 : 850)); }
    timer = setTimeout(tick, 1200);
    document.addEventListener('visibilitychange', function () {
      clearTimeout(timer); if (!document.hidden) timer = setTimeout(tick, 900);
    });
  })();

  // ---------- math ----------
  function tex(el) {
    if (window.renderMathInElement) {
      window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
    }
  }

  // ---------- examples ----------
  var EXAMPLES = [
    {
      tag: '兩點等距',
      en: 'Let $A(1,\\,-2)$ and $B(4,\\,3)$. $P$ is a moving point such that $PA = PB$. Find the equation of the locus of $P$.',
      zh: '設 $A(1,\\,-2)$ 及 $B(4,\\,3)$。$P$ 為一動點，使得 $PA = PB$。求 $P$ 的軌跡方程。',
      setup: '兩點模式：$M = 0$，然後順序入 $x_1,\\ y_1,\\ x_2,\\ y_2$。',
      inp: { M: 0, A: 1, B: -2, C: 4, D: 3 },
      ans: '$y = -\\dfrac{3}{5}x + 2$，即 $3x + 5y - 10 = 0$。',
      work: '手計核對：$AB$ 中點 $\\left(\\tfrac{5}{2},\\ \\tfrac{1}{2}\\right)$，$AB$ 斜率 $\\tfrac{5}{3}$，所以垂直平分線斜率 $-\\tfrac{3}{5}$。代入中點得 $c = \\tfrac{1}{2} + \\tfrac{3}{5}\\cdot\\tfrac{5}{2} = 2$。'
    },
    {
      tag: '有 y 軸',
      en: '$P$ is a moving point such that the distance from $P$ to the $y$-axis is equal to the distance from $P$ to the straight line $L:\\ 3x + 4y - 12 = 0$. Find the equation of the locus of $P$.',
      zh: '$P$ 為一動點，使得 $P$ 與 $y$ 軸的距離等於 $P$ 與直線 $L:\\ 3x + 4y - 12 = 0$ 的距離。求 $P$ 的軌跡方程。',
      setup: '$y$ 軸即係 $x = 0$，寫成 $1x + 0y + 0 = 0$。所以 $M = 1$，然後入 $1,\\ 0,\\ 0$ 同 $3,\\ 4,\\ -12$。',
      inp: { M: 1, A: 1, B: 0, C: 0, D: 3, X: 4, Y: -12 },
      ans: '$y = \\tfrac{1}{2}x + 3$ 或 $y = -2x + 3$，即 $x - 2y + 6 = 0$ 或 $2x + y - 3 = 0$。',
      work: '手計核對：$|x| = \\dfrac{|3x + 4y - 12|}{5}$，即 $5x = \\pm(3x + 4y - 12)$。取 $+$ 得 $y = \\tfrac{1}{2}x + 3$；取 $-$ 得 $y = -2x + 3$。'
    },
    {
      tag: '兩條平行線',
      en: '$P$ is a moving point which is equidistant from the straight lines $L_1:\\ x - 2y + 3 = 0$ and $L_2:\\ 2x - 4y - 5 = 0$. Find the equation of the locus of $P$.',
      zh: '$P$ 為一動點，與直線 $L_1:\\ x - 2y + 3 = 0$ 及 $L_2:\\ 2x - 4y - 5 = 0$ 等距。求 $P$ 的軌跡方程。',
      setup: '$M = 1$，然後入 $1,\\ -2,\\ 3$ 同 $2,\\ -4,\\ -5$。兩條線平行，程式只會出一條。',
      inp: { M: 1, A: 1, B: -2, C: 3, D: 2, X: -4, Y: -5 },
      ans: '$y = \\tfrac{1}{2}x + \\tfrac{1}{8}$，即 $4x - 8y + 1 = 0$。',
      work: '手計核對：$L_1$ 乘 2 得 $2x - 4y + 6 = 0$。正中間嗰條嘅常數項係 $\\tfrac{6 + (-5)}{2} = \\tfrac{1}{2}$，得 $2x - 4y + \\tfrac{1}{2} = 0$，即 $4x - 8y + 1 = 0$。'
    },
    {
      tag: '兩條相交線',
      en: '$P$ is a moving point which is equidistant from the straight lines $L_1:\\ x - y + 1 = 0$ and $L_2:\\ 7x + y - 3 = 0$. Find the equation of the locus of $P$.',
      zh: '$P$ 為一動點，與直線 $L_1:\\ x - y + 1 = 0$ 及 $L_2:\\ 7x + y - 3 = 0$ 等距。求 $P$ 的軌跡方程。',
      setup: '$M = 1$，然後入 $1,\\ -1,\\ 1$ 同 $7,\\ 1,\\ -3$。會出兩條角平分線。',
      inp: { M: 1, A: 1, B: -1, C: 1, D: 7, X: 1, Y: -3 },
      ans: '$y = -\\tfrac{1}{3}x + \\tfrac{4}{3}$ 或 $y = 3x + \\tfrac{1}{2}$，即 $x + 3y - 4 = 0$ 或 $6x - 2y + 1 = 0$。',
      work: '手計核對：$\\dfrac{|x - y + 1|}{\\sqrt{2}} = \\dfrac{|7x + y - 3|}{\\sqrt{50}}$。因為 $\\sqrt{50} = 5\\sqrt{2}$，得 $5(x - y + 1) = \\pm(7x + y - 3)$。兩條斜率 $-\\tfrac{1}{3} \\times 3 = -1$，互相垂直，啱。'
    },
    {
      tag: '答案係直企線：兩點',
      en: '$P$ is a moving point which is equidistant from $A(1,\\,3)$ and $B(5,\\,3)$. Find the equation of the locus of $P$.',
      zh: '$P$ 為一動點，與 $A(1,\\,3)$ 及 $B(5,\\,3)$ 等距。求 $P$ 的軌跡方程。',
      setup: '$M = 0$，然後入 $1,\\ 3,\\ 5,\\ 3$。兩點 $y$ 坐標一樣，程式會 Math ERROR。',
      inp: { M: 0, A: 1, B: 3, C: 5, D: 3 },
      ans: '$x = 3$',
      work: '$AB$ 打橫，垂直平分線一定係直企，經過中點 $(3,\\ 3)$，所以係 $x = \\tfrac{1 + 5}{2} = 3$。'
    },
    {
      tag: '答案有直企線：兩線',
      en: '$P$ is a moving point which is equidistant from the straight lines $L_1:\\ 2x - y = 0$ and $L_2:\\ 2x + y - 8 = 0$. Find the equation of the locus of $P$.',
      zh: '$P$ 為一動點，與直線 $L_1:\\ 2x - y = 0$ 及 $L_2:\\ 2x + y - 8 = 0$ 等距。求 $P$ 的軌跡方程。',
      setup: '$M = 1$，然後入 $2,\\ -1,\\ 0$ 同 $2,\\ 1,\\ -8$。出完第一條（$0,\\ 4$）之後就出 Math ERROR。',
      inp: { M: 1, A: 2, B: -1, C: 0, D: 2, X: 1, Y: -8 },
      ans: '$y = 4$ 或 $x = 2$',
      work: '程式出咗 $0,\\ 4$，即 $y = 4$，之後出 Math ERROR，代表另一條係直企線。兩條角平分線互相垂直，又一齊經過 $L_1$、$L_2$ 嘅交點 $(2,\\ 4)$，所以另一條係 $x = 2$。'
    }
  ];

  var exlist = document.getElementById('exlist');
  exlist.innerHTML = EXAMPLES.map(function (ex, i) {
    var keys = ex.inp.M === 0 ? ['M', 'A', 'B', 'C', 'D'] : ['M', 'A', 'B', 'C', 'D', 'X', 'Y'];
    var chips = keys.map(function (k) { return '<span class="chip"><i>' + k + '</i>' + E.lcd(ex.inp[k]) + '</span>'; }).join('');
    return '<article class="ex" data-i="' + i + '">' +
      '<div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
      '<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
      '<div class="ex-btns">' +
      '<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
      '<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
      '<div class="ex-panel" id="exin' + i + '" hidden><p>' + ex.setup + '</p><div class="chips">' + chips + '</div>' +
      '<div class="device ex-device"><div class="lcd"><div class="lcd-ind"><span data-ind="disp">Disp</span></div><div class="lcd-top"></div><div class="lcd-bot"></div></div>' +
      '<div class="device-keys"><button class="kc kc-exe big" type="button" data-act="exe">EXE</button><button class="kc big" type="button" data-act="restart">由頭再嚟</button></div></div>' +
      '<p class="note step-hint" aria-live="polite"></p></div>' +
      '<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><p class="work">' + ex.work + '</p></div></div>' +
      '</article>';
  }).join('');

  exlist.querySelectorAll('.ex').forEach(function (art, i) {
    var st = new Stepper(art.querySelector('.lcd'), art.querySelector('.step-hint'));
    st.load(E.runProgram(EXAMPLES[i].inp));
    art.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p) {
        var panel = document.getElementById(b.getAttribute('aria-controls'));
        var open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
      } else if (b.dataset.act === 'exe') st.exe();
      else if (b.dataset.act === 'restart') st.restart();
    });
  });

  // ---------- try it ----------
  var FIELDS = {
    pt: [['A', 'x₁', '1'], ['B', 'y₁', '-2'], ['C', 'x₂', '4'], ['D', 'y₂', '3']],
    ln: [['A', 'a₁', '1'], ['B', 'b₁', '0'], ['C', 'c₁', '0'], ['D', 'a₂', '3'], ['X', 'b₂', '4'], ['Y', 'c₂', '-12']]
  };
  var tryVals = { pt: {}, ln: {} };
  ['pt', 'ln'].forEach(function (m) { FIELDS[m].forEach(function (f) { tryVals[m][f[0]] = f[2]; }); });
  var tmode = 'ln';
  var tryFields = document.getElementById('tryFields');
  var tryStep = new Stepper(document.getElementById('tryLcd'), null);
  var tryResult = document.getElementById('tryResult');

  function renderFields() {
    tryFields.innerHTML = FIELDS[tmode].map(function (f) {
      return '<label class="fld"><span><b>' + f[0] + '</b> = ' + f[1] + '</span>' +
        '<input id="try-' + f[0] + '" inputmode="text" autocomplete="off" spellcheck="false" data-k="' + f[0] + '" value="' + esc(tryVals[tmode][f[0]]) + '"></label>';
    }).join('');
  }

  function computeTry() {
    var inp = { M: tmode === 'pt' ? 0 : 1 }, bad = false;
    tryFields.querySelectorAll('input').forEach(function (el) {
      var v = E.parseNum(el.value);
      tryVals[tmode][el.dataset.k] = el.value;
      el.classList.toggle('bad', isNaN(v));
      if (isNaN(v)) bad = true; else inp[el.dataset.k] = v;
    });
    if (bad) { tryResult.innerHTML = '<p class="err-msg">有格唔係數字。可以入 3、-3、1/2、0.5 或者 2√3。</p>'; return; }
    if (tmode === 'ln' && ((inp.A === 0 && inp.B === 0) || (inp.D === 0 && inp.X === 0))) {
      tryResult.innerHTML = '<p class="err-msg">a 同 b 唔可以兩個都係 0，咁樣唔係一條直線。</p>'; return;
    }
    if (tmode === 'pt' && inp.A === inp.C && inp.B === inp.D) {
      tryResult.innerHTML = '<p class="err-msg">兩點係同一點，任何位置都同佢「等距」，冇軌跡方程。</p>'; return;
    }
    var res = E.runProgram(inp);
    tryStep.load(res);
    var outs = res.ev.filter(function (e) { return e.t === 'out' || e.t === 'end'; }).map(function (e) { return E.lcd(e.x); });
    var tail = '';
    if (res.err) tail = tmode === 'pt' ? 'Math ERROR' : (outs.length ? '，之後 Math ERROR' : 'Math ERROR（一個數都未出）');
    var h = '<p>計數機會順序出：<b>' + (outs.length ? outs.join('，') : '') + tail + '</b></p>';
    res.lines.forEach(function (l) {
      var g = E.generalForm(l.m, l.c);
      h += '<p class="eq">$' + E.slopeForm(l.m, l.c) + '$' + (g ? '，即 $' + g + '$' : '') + '</p>';
    });
    if (res.err) {
      if (tmode === 'pt') h += '<p class="eq">答案係直企線：$x = ' + E.texNum((inp.A + inp.C) / 2) + '$</p>';
      else if (res.par) h += '<p class="eq">兩條都係直企線，中間嗰條係 $x = ' + E.texNum((-inp.C / inp.A - inp.Y / inp.D) / 2) + '$</p>';
      else {
        var det = inp.A * inp.X - inp.D * inp.B;
        if (!res.lines.length) h += '<p class="eq">兩條角平分線一條打橫、一條直企，都經過兩線交點，所以係 $y = ' + E.texNum((inp.C * inp.D - inp.A * inp.Y) / det) + '$ 同 $x = ' + E.texNum((-inp.C * inp.X + inp.Y * inp.B) / det) + '$</p>';
        else h += '<p class="eq">另一條係直企線，經過兩線交點，所以係 $x = ' + E.texNum((-inp.C * inp.X + inp.Y * inp.B) / det) + '$</p>';
      }
    }
    tryResult.innerHTML = h;
    tex(tryResult);
  }
  document.querySelectorAll('input[name="tmode"]').forEach(function (r) {
    r.addEventListener('change', function () { tmode = r.value; renderFields(); computeTry(); });
  });
  tryFields.addEventListener('input', computeTry);
  document.getElementById('try').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'exe') tryStep.exe(); else tryStep.restart();
  });
  renderFields(); computeTry();


  // ---------- tabs highlight ----------
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.tabs a'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) tabLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section').forEach(function (s) { io.observe(s); });
  }

  tex(document.body);
})();

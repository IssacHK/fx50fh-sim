(function () {
  'use strict';

  function parseNum(src) {
    var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/┘|⌟/g, '/');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
    var p = s.split('/');
    var v = parseFloat(p[0]);
    if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
    return v;
  }

  // the program: Tn = (a + (n-1)d) r^(n-1); add terms until the sum exceeds K
  function run(a, d, r, K) {
    var ev = [], X = 0, Y = 0;
    ev.push({ t: 'in', v: 'A', x: a }, { t: 'in', v: 'D', x: d }, { t: 'in', v: 'B', x: r }, { t: 'in', v: 'C', x: K });
    while (Y <= K) {
      X = X + 1; Y = Y + (a + (X - 1) * d) * Math.pow(r, X - 1);
      if (X > 200000) return { ev: ev, loop: true };
    }
    ev.push({ t: 'out', x: X, lab: 'n' }, { t: 'end', x: Y, lab: 'Sₙ' });
    return { ev: ev, n: X, S: Y };
  }
  function minus(s) { return s.replace(/-/g, '−'); }
  function fmt(x) {
    if (Object.is(x, -0)) x = 0;
    var s = String(Number(x.toPrecision(10)));
    var m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
    if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
    return minus(s);
  }

  // ---------- program listing ----------
  var TOK = {
    '?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
    '≤': ['≤', ['Prog', '▶', '▶', '4']],
    'While': ['While ', ['Prog', '▶', '▶', '▶', '▶', '1']], 'WhileEnd': ['WhileEnd', ['Prog', '▶', '▶', '▶', '▶', '2']],
    'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
    'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']],
    '+': ['+', ['+']], '−': ['−', ['−']], '^': ['^', ['^']], '(': ['(', ['(']], ')': [')', [')']]
  };
  '0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
  var LETKEY = { A: '(−)', D: 'sin', B: '°′″', C: 'hyp', X: ')', Y: ',' };
  function sp(s) { return s.split(' '); }
  var STEPS = [
    { parts: [{ rep: ['A', 'D', 'B', 'C'] }], tip: '次序：首項 A、公差 D、公比 B、目標 K。' },
    { parts: [sp('0 → X : 0 → Y :')], tip: 'X 數第幾項，Y 儲住和。' },
    { parts: [sp('While Y ≤ C :')], tip: 'While 喺 Prog 第 5 頁，≤ 喺第 3 頁。' },
    { parts: [sp('X + 1 → X :')] },
    { parts: [sp('Y + ( A + ( X − 1 ) D ) B ^ ( X − 1 → Y :')], tip: '兩個 − 都係減號。最尾 ^( 開咗括號，唔使閂。' },
    { parts: [sp('WhileEnd : X ◢ Y')], tip: '◢ 後面唔使撳 EXE 加「:」。最後一句 Y 後面乜都唔使加。入完撳 MODE 1 返出去。' }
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
  window.SeqEngine = { run: run, parseNum: parseNum, fmt: fmt, STEPS: STEPS, STMTS: STMTS, TOTAL: TOTAL };

  if (typeof document === 'undefined') return;

  // =====================================================================
  // page
  // =====================================================================
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
  function kc(k) {
    return '<kbd class="kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '') + '"' + '>' + esc(k) + '</kbd>';
  }
  function tex(el) {
    if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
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
  var KEY = 'seq61.steps';
  var done = STEPS.map(function () { return false; });
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } }
  document.getElementById('keymap').innerHTML = ['A', 'D', 'B', 'C', 'X', 'Y'].map(function (l) {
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

  // ---------- LCD stepper ----------
  var WHAT = { A: '首項 a', D: '公差 d', B: '公比 r', C: '目標 K' };
  function frames(res) {
    var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
    res.ev.forEach(function (e) {
      if (e.t === 'in') f.push({ top: e.v + '?', bot: fmt(e.x), hint: '輸入' + WHAT[e.v] + ' = ' + fmt(e.x) + '，撳 EXE' });
      else if (e.t === 'out') f.push({ top: '', bot: fmt(e.x), disp: true, hint: '最少 n = ' + fmt(e.x) + '，撳 EXE 繼續' });
      else f.push({ top: '', bot: fmt(e.x), hint: 'Sₙ = ' + fmt(e.x) + '（程式完）' });
    });
    if (res.loop) f.push({ top: '', bot: '', hint: '程式停唔到：Sₙ 永遠唔超過 K，要撳 AC 先停得' });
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
  function runList(l) { var v = l.map(parseNum); return run(v[0], v[1], v[2], v[3]); }

  // ---------- hero demo ----------
  (function () {
    var st = new Stepper(document.getElementById('heroLcd'), null);
    var cap = document.getElementById('heroCap');
    st.load(runList(['3', '0', '2', '1000']));
    function caption() { cap.textContent = st.i === st.f.length - 1 ? 'n = 9，S₉ = 1533' : 'a = 3，r = 2，S 超過 1000'; }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { st.i = st.f.length - 1; st.show(); caption(); return; }
    var timer;
    function tick() { st.exe(); caption(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 850); }
    timer = setTimeout(tick, 1200);
  })();

  // ---------- examples ----------
  var EXAMPLES = [
    {
      tag: '等比數列',
      en: 'The first term and the common ratio of a geometric sequence are $3$ and $2$ respectively. Find the least value of $n$ such that the sum of the first $n$ terms of the sequence exceeds $1000$.',
      zh: '一等比數列的首項及公比分別為 $3$ 及 $2$。求最小的 $n$，使該數列首 $n$ 項之和大於 $1000$。',
      list: ['3', '0', '2', '1000'],
      setup: '等比數列，公差入 $0$：$3,\\ 0,\\ 2,\\ 1000$。',
      ans: '$n = 9$，$S_9 = 1533$',
      work: '<p>手算：$S_n = \\dfrac{3(2^n - 1)}{2 - 1} > 1000$，$2^n > \\dfrac{1003}{3} = 334.33\\ldots$</p><p>$n \\log 2 > \\log 334.33\\ldots$，$n > 8.385\\ldots$，所以最少 $n = 9$。</p><p>計數機出 $9$ 同 $1533$，$S_9 = 3(2^9 - 1)$ 對得上。</p>'
    },
    {
      tag: '等差數列',
      en: 'The first term and the common difference of an arithmetic sequence are $5$ and $3$ respectively. Find the least value of $n$ such that the sum of the first $n$ terms exceeds $2000$.',
      zh: '一等差數列的首項及公差分別為 $5$ 及 $3$。求最小的 $n$，使該數列首 $n$ 項之和大於 $2000$。',
      list: ['5', '3', '1', '2000'],
      setup: '等差數列，公比入 $1$：$5,\\ 3,\\ 1,\\ 2000$。',
      ans: '$n = 36$，$S_{36} = 2070$',
      work: '<p>手算：$S_n = \\dfrac{n}{2}[2(5) + 3(n-1)] = \\dfrac{n(3n + 7)}{2} > 2000$，$3n^2 + 7n - 4000 > 0$。</p><p>正根 $\\dfrac{-7 + \\sqrt{48049}}{6} \\approx 35.37$，所以 $n > 35.37$，最少 $n = 36$。</p><p>計數機出 $36$ 同 $2070$。$S_{35} = 1960 < 2000 < S_{36}$。</p>'
    },
    {
      tag: '公比 0 與 1 之間',
      en: 'The first term and the common ratio of a geometric sequence are $1$ and $\\frac12$ respectively. Find the least value of $n$ such that the sum of the first $n$ terms exceeds $1.9$.',
      zh: '一等比數列的首項及公比分別為 $1$ 及 $\\frac12$。求最小的 $n$，使該數列首 $n$ 項之和大於 $1.9$。',
      list: ['1', '0', '0.5', '1.9'],
      setup: '$1,\\ 0,\\ 0.5,\\ 1.9$。公比亦可以入分數 <code>1┘2</code>。',
      ans: '$n = 5$，$S_5 = 1.9375$',
      work: '<p>手算：$S_n = \\dfrac{1 - (\\frac12)^n}{1 - \\frac12} = 2 - 2(\\tfrac12)^n > 1.9$，$(\\tfrac12)^n < 0.05$。</p><p>$n \\log \\tfrac12 < \\log 0.05$，兩邊除以負數 $\\log \\tfrac12$，不等號反轉：$n > 4.32\\ldots$，所以 $n = 5$。</p><p>$S_\\infty = 2$，所以 $K$ 入 $2$ 或以上，程式永遠唔停。</p>'
    },
    {
      tag: '和小於 K',
      en: 'The first term and the common ratio of a geometric sequence are $-3$ and $2$ respectively. Find the least value of $n$ such that the sum of the first $n$ terms is less than $-1000$.',
      zh: '一等比數列的首項及公比分別為 $-3$ 及 $2$。求最小的 $n$，使該數列首 $n$ 項之和小於 $-1000$。',
      list: ['3', '0', '2', '1000'],
      setup: '$S_n < -1000$ 即係 $-S_n > 1000$，所以 $a$ 改入 $+3$、$K$ 入 $1000$：$3,\\ 0,\\ 2,\\ 1000$。',
      ans: '$n = 9$，$S_9 = -1533$',
      work: '<p>計數機出 $9$ 同 $1533$（同例 1 一樣）。因為入咗 $-a$，真正嘅 $S_9 = -1533$。</p>'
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
      '<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><div class="work">' + ex.work + '</div></div></div></article>';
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
  var VALS = ['5', '3', '1', '2000'];
  var HEADS = ['首項 a', '公差 d', '公比 r', '目標 K'];
  var gridEl = document.getElementById('grid'), tryRes = document.getElementById('tryResult');
  var tryStep = new Stepper(document.getElementById('tryLcd'), document.getElementById('tryHint'));
  gridEl.innerHTML = '<p class="grow-lab">等差數列 $r = 1$，等比數列 $d = 0$</p><div class="grow">' + HEADS.map(function (h, i) {
    return '<label class="cell"><span class="gh">' + h + '</span><input id="g' + i + '" data-i="' + i + '" value="' + VALS[i] + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + h + '"></label>';
  }).join('') + '</div>';
  tex(gridEl);
  function computeTry() {
    var bad = false, v = [];
    gridEl.querySelectorAll('input').forEach(function (el) {
      var ok = true;
      try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
      el.classList.toggle('bad', !ok);
    });
    if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 0.5、1/2。</p>'; return; }
    var res = run(v[0], v[1], v[2], v[3]);
    tryStep.load(res);
    if (res.loop) { tryRes.innerHTML = '<div class="res-big"><p>計數機會一直轉落去，要撳 <b>AC</b> 停。</p><p class="note">$S_n$ 永遠唔超過 $K$。</p></div>'; tex(tryRes); return; }
    tryRes.innerHTML = '<div class="res-big"><p>最少 $n = ' + res.n + '$，$S_n = ' + fmt(res.S).replace('−', '-') + '$</p>' + '</div>';
    tex(tryRes);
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

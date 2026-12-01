(function () {
'use strict';
function parseNum(src) {
var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/┘|⌟/g, '/');
if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
var p = s.split('/'), v = parseFloat(p[0]);
if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
return v;
}
function run(x, y, a, b, c) {
var ev = [{ t: 'in', v: 'X', s: fz(x, y) }, { t: 'in', v: 'A', s: fmt(a) }, { t: 'in', v: 'B', s: fmt(b) }, { t: 'in', v: 'C', s: fmt(c) }];
var n = a * a + b * b;
if (n === 0) { ev.push({ t: 'err' }); return { ev: ev, err: true }; }
var k = (a * x + b * y + c) / n, d = Math.abs(k) * Math.sqrt(n);
var F = [x - k * a, y - k * b], R = [x - 2 * k * a, y - 2 * k * b];
ev.push({ t: 'out', re: d, im: 0, key: 'd' }, { t: 'out', re: F[0], im: F[1], key: 'F' }, { t: 'end', re: R[0], im: R[1], key: 'R' });
return { ev: ev, err: false, k: k, d: d, F: F, R: R, n: n, N: a * x + b * y + c };
}
function fmt(x) {
if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0;
var s = String(Number(x.toPrecision(10))), m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
return s.replace(/-/g, '−');
}
function fz(re, im) {
var r = fmt(re), i = fmt(im);
if (i === '0') return r;
var u = i.replace('−', ''), t = (u === '1' ? '' : u) + 'i';
return r === '0' ? (i.charAt(0) === '−' ? '−' : '') + t : r + (i.charAt(0) === '−' ? '−' : '+') + t;
}
var TOK = {
'?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']],
'+': ['+', ['+']], '−': ['−', ['−']], '÷': ['÷', ['÷']], '(': ['(', ['(']], ')': [')', [')']], '²': ['²', ['x²']], 'i': ['i', ['ENG']],
'Conjg(': ['Conjg(', ['SHIFT', ',']], 'Abs(': ['Abs(', ['SHIFT', ')']]
};
'0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
var LETKEY = { A: '(−)', B: '°′″', C: 'hyp', X: ')', Y: ',' };
function sp(s) { return s.split(' '); }
var STEPS = [
{ rep: ['X', 'A', 'B', 'C'], tip: 'X? 係點 P，(x, y) 入做 x + yi。A? B? C? 係直線 ax + by + c = 0 嘅 a、b、c。' },
{ t: sp('A + B i → A :'), tip: 'i 係 ENG 鍵（CMPLX 模式）。將直線嘅 (a, b) 砌成一個複數 a + bi。' },
{ t: sp('( Conjg( A ) X + A Conjg( X ) + 2 C ) ÷ 2 ÷ Abs( A ) ² → Y :'), tip: 'Conjg( 係 SHIFT ,（逗號掣），Abs( 係 SHIFT ) 。每個 ) 都要撳。呢句計出 Y = (ax₀ + by₀ + c) ÷ (a² + b²)。' },
{ t: sp('Abs( Y A ◢'), tip: '◢ 之前唔使閂括號。呢句出距離。' },
{ t: sp('X − Y A ◢'), tip: '呢句出垂足。' },
{ t: sp('X − 2 Y A'), tip: '出鏡像。入完撳 MODE 1 返出去。' }
];
function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '); }
var TOTAL = 0;
STEPS.forEach(function (S) {
S.toks = S.rep ? [].concat.apply([], S.rep.map(function (l) { return ['?', '→', l, ':']; })) : S.t;
S.code = S.rep ? 'X?, A?, B?, C?（四次 ?→字母:）' : codeOf(S.toks);
S.bytes = S.toks.length; TOTAL += S.bytes;
});
var LISTING = STEPS.map(function (S) { return S.toks.map(function (k) { return TOK[k][0] + (k === ':' ? '\n' : k === '◢' ? '\n' : ''); }).join(''); }).join('').replace(/\n$/, '').replace(/:\n?$/, '');
window.PtEngine = { run: run, fz: fz, TOTAL: TOTAL, LISTING: LISTING };
if (typeof document === 'undefined') return;

var $ = function (id) { return document.getElementById(id); };
var NAME = { d: '距離 d', F: '垂足 F', R: '鏡像 P′' };
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
function kc(k) { return '<kbd class="kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '') + '">' + esc(k) + '</kbd>'; }
function tex(el) {
if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
}
function pt(p) { return '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ')'; }
function grp(k) { return '<span class="grp"><span class="glab">' + esc(TOK[k][0]) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>'; }
function keysHTML(S) {
if (S.rep) {
var g = grp('?') + grp('→') + '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
var ls = S.rep.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('');
return '<div class="rep"><p class="rep-note">同一組鍵撳 4 次，字母順序係 X、A、B、C</p><div class="keys">' + g + '</div><div class="letters">' + ls + '</div></div>';
}
return '<div class="keys">' + S.toks.map(grp).join('') + '</div>';
}
$('keymap').innerHTML = ['A', 'B', 'C', 'X', 'Y'].map(function (l) { return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>'; }).join('');
document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = TOTAL; });
$('fullListing').textContent = LISTING;

// ---------- steps, progress, focus ----------
var linesEl = $('lines'), done = STEPS.map(function () { return false; }), SK = 'ptline.steps';
try { var s0 = JSON.parse(localStorage.getItem(SK) || 'null'); if (Array.isArray(s0) && s0.length === STEPS.length) done = s0.map(Boolean); } catch (e) { }
function save() { try { localStorage.setItem(SK, JSON.stringify(done)); } catch (e) { } }
linesEl.innerHTML = STEPS.map(function (S, i) {
return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
'<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
keysHTML(S) + '<p class="tip">' + esc(S.tip) + '</p></div></li>';
}).join('');
function refresh() {
var n = 0, b = 0;
STEPS.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
$('progBar').style.width = (100 * b / TOTAL) + '%';
$('progText').textContent = n === STEPS.length ? '全部 ' + n + ' 組入晒，共 ' + TOTAL + ' 步。' : n + ' / ' + STEPS.length + ' 組，' + b + ' / ' + TOTAL + ' 步';
}
linesEl.addEventListener('change', function (e) { var li = e.target.closest('.line'); if (!li) return; done[+li.dataset.i] = e.target.checked; save(); refresh(); });
linesEl.addEventListener('click', function (e) {
if (e.target.closest('.tick')) return;
var li = e.target.closest('.line'); if (!li) return;
done[+li.dataset.i] = !done[+li.dataset.i]; save(); refresh();
});
$('resetProg').addEventListener('click', function () { done = STEPS.map(function () { return false; }); save(); refresh(); });
var focus = $('focus'), cur = 0, lastFocus = null;
function renderFocus() {
var S = STEPS[cur], before = 0;
for (var i = 0; i < cur; i++) before += STEPS[i].bytes;
$('focusTitle').textContent = '第 ' + (cur + 1) + ' / ' + STEPS.length + ' 組';
$('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + TOTAL + ' 步';
$('focusBar').style.width = (100 * before / TOTAL) + '%';
$('focusCode').textContent = S.code;
$('focusKeys').innerHTML = keysHTML(S);
$('focusTip').textContent = S.tip;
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
document.addEventListener('keydown', function (e) {
if (focus.hidden) return;
if (e.key === 'Escape') closeFocus();
});
refresh();

// ---------- LCD stepper ----------
var PN = { X: '點 P', A: 'a', B: 'b', C: 'c' };
function frames(res) {
var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
res.ev.forEach(function (e) {
if (e.t === 'in') f.push({ top: e.v + '?', bot: e.s, hint: '輸入' + PN[e.v] + ' = ' + e.s + (e.v === 'X' ? '（i 係 ENG）' : '') + '，撳 EXE' });
else if (e.t === 'err') f.push({ top: 'Math ERROR', bot: '', hint: 'Math ERROR：a = b = 0，唔係一條直線' });
else {
var last = e.t === 'end', nm = NAME[e.key], tail = last ? '（程式完）' : '，撳 EXE 繼續';
if (e.key === 'd') { f.push({ top: '', bot: fmt(e.re), disp: true, hint: nm + ' = ' + fmt(e.re) + tail }); return; }
if (fmt(e.im) === '0') { f.push({ top: '', bot: fmt(e.re), disp: !last, hint: nm + ' = ' + fmt(e.re) + '（y = 0，冇 R⇔I）' + tail }); return; }
f.push({ top: '', bot: fmt(e.re), disp: !last, ri: true, hint: nm + ' 嘅 x = ' + fmt(e.re) + '，撳 SHIFT EXE 睇 y' });
f.push({ top: '', bot: fmt(e.im) + 'i', disp: !last, ri: true, hint: '（撳咗 SHIFT EXE）' + nm + ' 嘅 y = ' + fmt(e.im) + tail });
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
function runP(p) { return run(p[0], p[1], p[2], p[3], p[4]); }

(function () {
var st = new Stepper($('heroLcd'), null), cap = $('heroCap');
st.load(runP([6, 1, 1, 1, -3]));
var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, timer;
function caption() { cap.textContent = st.i >= st.f.length - 4 ? '距離 2√2，垂足 (4, −1)，鏡像 (2, −3)' : 'P(6, 1)，直線 x + y − 3 = 0'; }
if (reduce) { st.i = st.f.length - 1; st.show(); caption(); return; }
function tick() { st.exe(); caption(); timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : st.i === 0 ? 1500 : 900); }
timer = setTimeout(tick, 1200);
})();

// ---------- examples ----------
var EXAMPLES = [
{
tag: '距離、垂足、鏡像', pts: [6, 1, 1, 1, -3],
en: 'Let $P$ be the point $(6,\\ 1)$ and $L$ be the straight line $x + y - 3 = 0$. Find (a) the shortest distance from $P$ to $L$, (b) the coordinates of the foot of the perpendicular from $P$ to $L$, (c) the coordinates of the reflection of $P$ in $L$.',
zh: '設 $P$ 為點 $(6,\\ 1)$，$L$ 為直線 $x + y - 3 = 0$。求 (a) $P$ 到 $L$ 的最短距離，(b) 由 $P$ 到 $L$ 的垂線的垂足的坐標，(c) $P$ 關於 $L$ 的反射像的坐標。',
setup: 'X? 入 $6 + i$（<kbd class="kc">6</kbd><kbd class="kc">+</kbd><kbd class="kc">ENG</kbd>），A? B? C? 入 $1,\\ 1,\\ -3$。',
ans: '(a) $2\\sqrt{2}$　(b) $(4,\\ -1)$　(c) $(2,\\ -3)$',
work: '計數機出 $2.828427125$、$4 - i$、$2 - 3i$。手算：$k = \\dfrac{6 + 1 - 3}{2} = 2$，$d = \\dfrac{4}{\\sqrt{2}} = 2\\sqrt{2}$，$F = (6 - 2,\\ 1 - 2)$，$P\' = (6 - 4,\\ 1 - 4)$。'
},
{
tag: '相切', pts: [1, 2, 3, 4, -26],
en: 'Show that the line $3x + 4y - 26 = 0$ touches the circle $(x - 1)^2 + (y - 2)^2 = 9$, and find the coordinates of the point of contact.',
zh: '證明直線 $3x + 4y - 26 = 0$ 與圓 $(x - 1)^2 + (y - 2)^2 = 9$ 相切，並求切點的坐標。',
setup: '圓心 $(1,\\ 2)$ 當 $P$：X? 入 $1 + 2i$，A? B? C? 入 $3,\\ 4,\\ -26$。',
ans: '圓心到直線嘅距離 $= 3 = r$，所以相切；切點 $\\left(\\dfrac{14}{5},\\ \\dfrac{22}{5}\\right)$',
work: '$d = \\dfrac{|3 + 8 - 26|}{\\sqrt{3^2 + 4^2}} = \\dfrac{15}{5} = 3 = r$。切點就係圓心嘅垂足：計數機出 $3$、$2.8 + 4.4i$，即 $(\\tfrac{14}{5},\\ \\tfrac{22}{5})$。'
}
];
var exlist = $('exlist'), exS = [];
exlist.innerHTML = EXAMPLES.map(function (ex, i) {
return '<article class="ex"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
'<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
'<div class="ex-btns"><button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
'<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
'<div class="ex-panel" id="exin' + i + '" hidden><p>' + ex.setup + '</p>' +
'<div class="device ex-device"><div class="lcd"><div class="lcd-ind"><span data-ind="disp">Disp</span><span data-ind="ri">R⇔I</span></div><div class="lcd-top"></div><div class="lcd-bot"></div></div>' +
'<div class="device-keys"><button class="kc kc-exe big" type="button" data-act="exe">EXE</button><button class="kc big" type="button" data-act="restart">由頭再嚟</button></div></div>' +
'<p class="note step-hint" aria-live="polite"></p></div>' +
'<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><p class="work">' + ex.work + '</p></div></div></article>';
}).join('');
exlist.querySelectorAll('.ex').forEach(function (art, i) {
exS[i] = new Stepper(art.querySelector('.lcd'), art.querySelector('.step-hint'));
exS[i].load(runP(EXAMPLES[i].pts));
art.addEventListener('click', function (e) {
var b = e.target.closest('button'); if (!b) return;
if (b.dataset.p) { var open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); $(b.getAttribute('aria-controls')).hidden = !open; }
else if (b.dataset.act === 'exe') exS[i].exe(); else if (b.dataset.act === 'restart') exS[i].restart();
});
});

// ---------- try it ----------
var VALS = ['6', '1', '1', '1', '-3'], HEAD = ['x<sub>0</sub>', 'y<sub>0</sub>', 'a', 'b', 'c'];
var gridEl = $('grid'), tryRes = $('tryResult'), tryStep = new Stepper($('tryLcd'), $('tryHint'));
gridEl.innerHTML = '<div class="grow">' + HEAD.map(function (h, i) {
return '<label class="cell"><span class="gh">' + h + '</span><input data-i="' + i + '" value="' + VALS[i] + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="' + h.replace(/<[^>]+>/g, '') + '"></label>';
}).join('') + '</div>';
function computeTry() {
var bad = false, v = [];
gridEl.querySelectorAll('input').forEach(function (el) {
var ok = true;
try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
el.classList.toggle('bad', !ok);
});
if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
var r = runP(v);
tryStep.load(r);
if (r.err) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：$a = b = 0$ 唔係一條直線。</p></div>'; tex(tryRes); return; }
var rows = [['距離 d', fmt(r.d)], ['垂足 F', pt(r.F)], ['鏡像 P\'', pt(r.R)]].map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('');
tryRes.innerHTML = '<div class="scroll"><table class="io"><thead><tr><th>答案</th><th>數值</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
'<p class="note">手算：$k = \\dfrac{' + fmt(r.N) + '}{' + fmt(r.n) + '} = ' + fmt(r.k).replace('−', '-') + '$。</p>';
tex(tryRes);
}
gridEl.addEventListener('input', computeTry);
$('try').addEventListener('click', function (e) {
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

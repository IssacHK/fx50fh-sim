(function () {
'use strict';
function parseNum(src) {
var s = String(src).replace(/\s+/g, '').replace(/[−–]/g, '-');
if (!/^[+-]?(\d+\.?\d*|\.\d+)(\/(\d+\.?\d*|\.\d+))?$/.test(s)) throw new Error('bad');
var p = s.split('/'), v = parseFloat(p[0]);
if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
return v;
}
function fmt(x) {
if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0;
var s = String(Number(x.toPrecision(10))), m = /^(-?[\d.]+)e([+-]\d+)$/.exec(s);
if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
return s.replace(/-/g, '−');
}
function nearFrac(x) {
for (var d = 1; d <= 60; d++) { var n = Math.round(x * d); if (Math.abs(x - n / d) < 1e-9 * Math.max(1, Math.abs(x))) return [n, d]; }
return null;
}
// the program: centre, r, D+Ei, F  (same arithmetic as the calculator, in plain reals)
function run(p) {
var ev = [], P = ['A', 'B', 'C'];
p.forEach(function (q, i) { ev.push({ t: 'in', v: P[i], re: q[0], im: q[1] }); });
var bx = p[1][0] - p[0][0], by = p[1][1] - p[0][1], cx = p[2][0] - p[0][0], cy = p[2][1] - p[0][1];
var d = 2 * (bx * cy - by * cx), sc = Math.max(1, Math.abs(bx * cy), Math.abs(by * cx));
if (Math.abs(d) < 1e-12 * sc) { ev.push({ t: 'err' }); return { ev: ev, err: true }; }
var b2 = bx * bx + by * by, c2 = cx * cx + cy * cy, ux = (cy * b2 - by * c2) / d, uy = (bx * c2 - cx * b2) / d;
var h = p[0][0] + ux, k = p[0][1] + uy, r = Math.hypot(ux, uy), F = h * h + k * k - r * r;
ev.push({ t: 'out', k: 'O', re: h, im: k }, { t: 'out', k: 'r', re: r, im: 0 }, { t: 'out', k: 'DE', re: -2 * h, im: -2 * k }, { t: 'end', k: 'F', re: F, im: 0 });
return { ev: ev, h: h, k: k, r: r, D: -2 * h, E: -2 * k, F: F };
}
var TOK = {
'?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']],
'+': ['+', ['+']], '−': ['−', ['−']], '(−)': ['−', ['(−)']], '÷': ['÷', ['÷']], '(': ['(', ['(']], ')': [')', [')']], '²': ['²', ['x²']],
'Conjg(': ['Conjg(', ['SHIFT', ',']], 'Abs(': ['Abs(', ['SHIFT', ')']]
};
'0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
var LETKEY = { A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',' };
function sp(s) { return s.split(' '); }
var STEPS = [
{ parts: [{ rep: ['A', 'B', 'C'] }], tip: '每個點入做 x + yi。' },
{ parts: [sp('B − A → B : ( C − A ) ÷ B → X :')] },
{ parts: [sp('A + B ( X − Abs( X ) ² ) ÷ ( X − Conjg( X → Y ◢')], tip: 'Abs( 係 SHIFT ) ，Conjg( 係 SHIFT ,。◢ 之前唔使閂括號。出圓心。' },
{ parts: [sp('Abs( A − Y → D ◢')], tip: '出半徑。' },
{ parts: [sp('(−) 2 Y ◢')], tip: '句頭個負號用 (−) 掣。出 D + Ei。' },
{ parts: [sp('Abs( Y ) ² − D ²')], tip: '最後出 F，唔使加 ◢。入完撳 MODE 1 返出去。' }
];
function flat(S) {
var t = [];
S.parts.forEach(function (p) { if (p.rep) p.rep.forEach(function (l) { t.push('?', '→', l, ':'); }); else t = t.concat(p); });
return t;
}
function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=\S)/g, ': ').replace(/◢(?=\S)/g, '◢ '); }
var total = 0, stm = [], cur0 = [];
STEPS.forEach(function (S) {
S.toks = flat(S); S.code = codeOf(S.toks); S.bytes = S.toks.length; total += S.bytes;
S.toks.forEach(function (k) { cur0.push(k); if (k === ':' || k === '◢') { stm.push(codeOf(cur0).trim()); cur0 = []; } });
});
if (cur0.length) stm.push(codeOf(cur0).trim());
window.Circle3 = { run: run, total: total, stm: stm, fmt: fmt, parseNum: parseNum };
if (typeof document === 'undefined') return;

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
var $ = function (id) { return document.getElementById(id); };
var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
function kc(k) { return '<kbd class="kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '') + '"' + '>' + esc(k) + '</kbd>'; }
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
function term(c, v) {
if (Math.abs(c) < 1e-11) return '';
var n = numTex(Math.abs(c));
return (c < 0 ? '-' : '+') + (v && n === '1' ? '' : n) + v;
}
function eqTex(r) { return 'x^2+y^2' + term(r.D, 'x') + term(r.E, 'y') + term(r.F, '') + '=0'; }

document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = total; });
$('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y'].map(function (l) { return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>'; }).join('');
function grp(k) { return '<span class="grp"><span class="glab">' + esc(TOK[k][0]) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>'; }
function keysHTML(S) {
return S.parts.map(function (p) {
if (!p.rep) return '<div class="keys">' + p.map(grp).join('') + '</div>';
var g = grp('?') + grp('→') + '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
var ls = p.rep.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('');
return '<div class="rep"><p class="rep-note">同一組鍵撳 3 次，字母順序係 A、B、C</p><div class="keys">' + g + '</div><div class="letters">' + ls + '</div></div>';
}).join('');
}

var linesEl = $('lines'), done = STEPS.map(function () { return false; });
try { var sv = JSON.parse(localStorage.getItem('circle3.steps') || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
function save() { try { localStorage.setItem('circle3.steps', JSON.stringify(done)); } catch (e) { } }
linesEl.innerHTML = STEPS.map(function (S, i) {
return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
'<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
keysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
}).join('');
$('fullListing').textContent = stm.join('\n');
function refresh() {
var n = 0, b = 0;
STEPS.forEach(function (S, i) { if (done[i]) { n++; b += S.bytes; } });
linesEl.querySelectorAll('.line').forEach(function (li, i) { li.classList.toggle('done', done[i]); li.querySelector('input').checked = done[i]; });
$('progBar').style.width = (100 * b / total) + '%';
$('progText').textContent = n === STEPS.length ? '全部 ' + n + ' 組入晒，共 ' + total + ' 步。' : n + ' / ' + STEPS.length + ' 組，' + b + ' / ' + total + ' 步';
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
$('focusSub').textContent = '呢組 ' + S.bytes + ' 步，入完共 ' + (before + S.bytes) + ' / ' + total + ' 步';
$('focusBar').style.width = (100 * before / total) + '%';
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
refresh();

function zs(re, im) {
var r = fmt(re), i = fmt(Math.abs(im) < 1e-11 ? 0 : im);
if (i === '0') return r;
if (r === '0') return (i === '1' ? '' : i === '−1' ? '−' : i) + 'i';
var a = i.replace('−', '');
return r + (i.charAt(0) === '−' ? '−' : '+') + (a === '1' ? '' : a) + 'i';
}
var PT = { A: '第 1 點', B: '第 2 點', C: '第 3 點' }, NM = { O: '圓心', r: '半徑 r', DE: 'D + Ei', F: 'F' };
function frames(res) {
var f = [{ top: 'Prog 1', bot: '', hint: '撳 EXE 開始行程式' }];
res.ev.forEach(function (e) {
if (e.t === 'in') f.push({ top: e.v + '?', bot: zs(e.re, e.im), hint: '輸入' + PT[e.v] + ' ' + zs(e.re, e.im) + '（i 係 ENG），撳 EXE' });
else if (e.t === 'err') f.push({ top: 'Math ERROR', bot: '', hint: 'Math ERROR：三點共線，或者有兩點重複' });
else {
var last = e.t === 'end', nm = NM[e.k], two = Math.abs(e.im) >= 1e-11, nx = last ? '（程式完）' : '，撳 EXE 繼續';
if (!two) { f.push({ top: '', bot: fmt(e.re), disp: !last, hint: nm + ' = ' + fmt(e.re) + nx }); return; }
var x = e.k === 'DE' ? 'D' : 'x', y = e.k === 'DE' ? 'E' : 'y';
f.push({ top: '', bot: fmt(e.re), disp: !last, ri: true, hint: nm + ' 嘅 ' + x + ' = ' + fmt(e.re) + '，撳 SHIFT EXE 睇 ' + y });
f.push({ top: '', bot: fmt(e.im) + 'i', disp: !last, ri: true, hint: '（撳咗 SHIFT EXE）' + nm + ' 嘅 ' + y + ' = ' + fmt(e.im) + nx });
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

var EX = [
{
tag: '三點圓',
en: 'The coordinates of $A$, $B$ and $C$ are $(5,\\ 5)$, $(7,\\ 1)$ and $(-1,\\ -3)$ respectively. Find the equation of the circle passing through $A$, $B$ and $C$.',
zh: '$A$、$B$ 及 $C$ 的坐標分別為 $(5,\\ 5)$、$(7,\\ 1)$ 及 $(-1,\\ -3)$。求通過 $A$、$B$ 及 $C$ 的圓的方程。',
pts: [[5, 5], [7, 1], [-1, -3]],
setup: '三點入 $5 + 5i$、$7 + i$、$-1 - 3i$。負數開頭用 (−) 掣；$7 + i$ 嘅 $i$ 直接撳 ENG。',
ans: '$x^2 + y^2 - 4x - 2y - 20 = 0$；圓心 $(2,\\ 1)$，半徑 $5$',
work: '代入 $x^2 + y^2 + Dx + Ey + F = 0$：$5D + 5E + F = -50$，$7D + E + F = -50$，$-D - 3E + F = -10$。前兩式相減得 $D = 2E$；第一、三式相減得 $6D + 8E = -40$，所以 $E = -2$，$D = -4$，$F = -20$。程式出 $2 + i$、$5$、$-4 - 2i$、$-20$，一致。'
},
{
tag: '直角三角形',
en: 'The coordinates of $A$, $B$ and $C$ are $(1,\\ 1)$, $(1,\\ 5)$ and $(4,\\ 1)$ respectively. Find the equation of the circumcircle of $\\triangle ABC$.',
zh: '$A$、$B$ 及 $C$ 的坐標分別為 $(1,\\ 1)$、$(1,\\ 5)$ 及 $(4,\\ 1)$。求 $\\triangle ABC$ 的外接圓的方程。',
pts: [[1, 1], [1, 5], [4, 1]],
setup: '三點入 $1 + i$、$1 + 5i$、$4 + i$。',
ans: '$x^2 + y^2 - 5x - 6y + 9 = 0$',
work: '$A$ 係直角，所以 $BC$ 係直徑，圓心係中點 $(2.5,\\ 3)$，$r = 2.5$，展開 $(x - 2.5)^2 + (y - 3)^2 = 6.25$ 得答案。程式出 $2.5 + 3i$、$2.5$、$-5 - 6i$、$9$。'
}
];
var exlist = $('exlist'), exSt = [];
exlist.innerHTML = EX.map(function (ex, i) {
return '<article class="ex" data-i="' + i + '"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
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
exSt[i] = new Stepper(art.querySelector('.lcd'), art.querySelector('.step-hint'));
exSt[i].load(run(EX[i].pts));
art.addEventListener('click', function (e) {
var b = e.target.closest('button'); if (!b) return;
if (b.dataset.p) { var open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); $(b.getAttribute('aria-controls')).hidden = !open; }
else if (b.dataset.act === 'exe') exSt[i].exe(); else if (b.dataset.act === 'restart') exSt[i].restart();
});
});

(function () {
var st = new Stepper($('heroLcd'), null);
st.load(run(EX[0].pts));
var timer;
function tick() { st.exe(); $('heroCap').textContent = st.i >= st.f.length - 2 ? '圓心 (2, 1)，r = 5' : '(5, 5)，(7, 1)，(−1, −3)'; timer = setTimeout(tick, st.i === st.f.length - 1 ? 3200 : 900); }
timer = setTimeout(tick, 1200);
})();
var VALS = ['5', '5', '7', '1', '-1', '-3'], gridEl = $('grid'), tryRes = $('tryResult');
var tryStep = new Stepper($('tryLcd'), $('tryHint'));
gridEl.innerHTML = [0, 1, 2].map(function (r) {
return '<p class="grow-lab">第 ' + (r + 1) + ' 點</p><div class="grow g2">' + [0, 1].map(function (c) {
var i = r * 2 + c, h = c ? 'y' : 'x';
return '<label class="cell"><span class="gh">' + h + '<sub>' + (r + 1) + '</sub></span><input data-i="' + i + '" value="' + VALS[i] + '" inputmode="text" autocomplete="off" spellcheck="false" aria-label="第 ' + (r + 1) + ' 點 ' + h + '"></label>';
}).join('') + '</div>';
}).join('');
function computeTry() {
var bad = false, v = [];
gridEl.querySelectorAll('input').forEach(function (el) {
var ok = true;
try { v[+el.dataset.i] = parseNum(el.value); } catch (e) { ok = false; bad = true; }
el.classList.toggle('bad', !ok);
});
if (bad) { tryRes.innerHTML = '<p class="err-msg">有格睇唔明。可以入整數、小數或者分數，例如 3、−2、0.5、1/3。</p>'; return; }
var res = run([[v[0], v[1]], [v[2], v[3]], [v[4], v[5]]]);
tryStep.load(res);
if (res.err) { tryRes.innerHTML = '<div class="res-big"><p>計數機出 <b>Math ERROR</b>：三點共線，或者有兩點重複，過唔到圓。</p></div>'; return; }
var rows = [['圓心 $(h,\\ k)$', '(' + numTex(res.h) + ',\\ ' + numTex(res.k) + ')'], ['半徑 $r$', fmt(res.r).replace('−', '-')], ['$D$', numTex(res.D)], ['$E$', numTex(res.E)], ['$F$', numTex(res.F)]]
.map(function (r) { return '<tr><td>' + r[0] + '</td><td>$' + r[1] + '$</td></tr>'; }).join('');
tryRes.innerHTML = '<div class="res-big"><p>' + texStr(eqTex(res)) + '</p></div><div class="scroll"><table class="io"><tbody>' + rows + '</tbody></table></div>';
tex(tryRes);
}
gridEl.addEventListener('input', computeTry);
$('try').addEventListener('click', function (e) {
var b = e.target.closest('button[data-act]'); if (!b) return;
if (b.dataset.act === 'exe') tryStep.exe(); else tryStep.restart();
});
computeTry();
tex(document.body);
})();

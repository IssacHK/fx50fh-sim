(function () {
'use strict';
// ---------- complex helpers (same arithmetic as the CMPLX program) ----------
function cx(re, im) { return { re: re, im: im || 0 }; }
function add(a, b) { return cx(a.re + b.re, a.im + b.im); }
function sub(a, b) { return cx(a.re - b.re, a.im - b.im); }
function mul(a, b) { return cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
function div(a, b) { var d = b.re * b.re + b.im * b.im; if (d === 0) throw new Error('math'); return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); }
function conj(a) { return cx(a.re, -a.im); }
function absz(a) { return Math.hypot(a.re, a.im); }

// area mode: running closed area after each vertex (first vertex shows nothing yet)
function areaRun(pts) {
var A = pts[0], B = A, M = cx(0), out = [];
for (var k = 1; k < pts.length; k++) {
var C = pts[k];
M = add(M, mul(C, conj(B)));
B = C;
var T = add(M, mul(A, conj(C)));
out.push(0.25 * absz(sub(T, conj(T))));
}
return out;
}
// intersection mode: PQ meets RS; throws on parallel lines
function interRun(P, Q, R, S) {
var D = sub(S, R), u = div(sub(R, P), D), v = div(sub(Q, P), D);
var t = div(sub(u, conj(u)), sub(v, conj(v)));
return add(P, mul(sub(Q, P), t));
}

function fmt(x) {
if (Object.is(x, -0) || Math.abs(x) < 1e-11) x = 0;
var s = String(Number(x.toPrecision(10))), m = /^(-?[0-9.]+)e([+-][0-9]+)$/.exec(s);
if (m) s = m[1] + '×10^' + parseInt(m[2], 10);
return s.replace(/-/g, '−');
}
function zs(z) {
var r = fmt(z.re), i = fmt(Math.abs(z.im) < 1e-11 ? 0 : z.im);
if (i === '0') return r;
if (r === '0') return (i === '1' ? '' : i === '−1' ? '−' : i) + 'i';
var a = i.replace('−', '');
return r + (i.charAt(0) === '−' ? '−' : '+') + (a === '1' ? '' : a) + 'i';
}
function nearFrac(x) {
for (var d = 1; d <= 200; d++) { var n = Math.round(x * d); if (Math.abs(x - n / d) < 1e-9 * Math.max(1, Math.abs(x))) return [n, d]; }
return null;
}
function fracStr(x) {
var q = nearFrac(x); if (!q) return fmt(x);
var s = (q[0] < 0 ? '−' : '') + Math.abs(q[0]);
return q[1] === 1 ? s : s + '/' + q[1];
}
function ptStr(z) { return '(' + fracStr(z.re) + ', ' + fracStr(z.im) + ')'; }

// point input: 3, -2.5, 1/3, 4i, 3+2i, 10/3-i, X, Y
function parseNum(s) {
if (!/^([0-9]+[.]?[0-9]*|[.][0-9]+)([/]([0-9]+[.]?[0-9]*|[.][0-9]+))?$/.test(s)) throw new Error('bad');
var p = s.split('/'), v = parseFloat(p[0]);
if (p.length === 2) { var d = parseFloat(p[1]); if (d === 0) throw new Error('bad'); v = v / d; }
return v;
}
function parsePt(src, mem) {
var s = String(src).replace(/[ ]+/g, '').replace(/[−–]/g, '-').toUpperCase();
if (s === 'X' || s === 'Y') { if (!mem[s]) throw new Error('mem'); return mem[s]; }
if (!s) throw new Error('bad');
var m = /^([+-]?[0-9./]+)?(([+-])([0-9./]*)I)?$/.exec(s);
var m2 = /^([+-]?)([0-9./]*)I$/.exec(s);
if (m2) { var c = m2[2] === '' ? 1 : parseNum(m2[2]); return cx(0, m2[1] === '-' ? -c : c); }
if (!m || !m[1] && !m[2]) throw new Error('bad');
var re = 0;
if (m[1]) { var sg = m[1].charAt(0) === '-' ? -1 : 1; re = sg * parseNum(m[1].replace(/^[+-]/, '')); }
var im = 0;
if (m[2]) { var c2 = m[4] === '' ? 1 : parseNum(m[4]); im = m[3] === '-' ? -c2 : c2; }
return cx(re, im);
}

// ---------- program groups (key by key) ----------
var TOK = {
'?': ['?', ['Prog', '1']], '→': ['→', ['Prog', '2']], ':': [':', ['EXE']], '◢': ['◢', ['Prog', '4']],
'⇒': ['⇒', ['Prog', '▶', '1']], 'Goto': ['Goto ', ['Prog', '▶', '▶', '▶', '1']], 'Lbl': ['Lbl ', ['Prog', '▶', '▶', '▶', '2']],
'A': ['A', ['ALPHA', '(−)']], 'B': ['B', ['ALPHA', '°′″']], 'C': ['C', ['ALPHA', 'hyp']], 'D': ['D', ['ALPHA', 'sin']],
'X': ['X', ['ALPHA', ')']], 'Y': ['Y', ['ALPHA', ',']], 'M': ['M', ['ALPHA', 'M+']],
'+': ['+', ['+']], '−': ['−', ['−']], '÷': ['÷', ['÷']], '(': ['(', ['(']], ')': [')', [')']], '.': ['.', ['.']],
'Ans': ['Ans', ['Ans']], 'Conjg(': ['Conjg(', ['SHIFT', ',']], 'Abs(': ['Abs(', ['SHIFT', ')']]
};
'0123456789'.split('').forEach(function (n) { TOK[n] = [n, [n]]; });
var LETKEY = { A: '(−)', B: '°′″', C: 'hyp', D: 'sin', X: ')', Y: ',', M: 'M+' };
function sp(s) { return s.split(' '); }
var STEPS = [
{ parts: [{ rep: ['M'] }, sp('M ⇒ Goto 1 :')], tip: 'M? 入 0 係面積模式，入其他數（例如 1）就跳去 Lbl 1 計交點。⇒ 喺 Prog 第 2 頁。' },
{ parts: [{ rep: ['A'] }, sp('A → B : Lbl 2 :'), { rep: ['C'] }], tip: '第一個頂點存入 A 同 B。Lbl 2 係面積 loop 嘅起點。' },
{ parts: [sp('M + C Conjg( B → M : C → B :')], tip: 'Conjg( 係 SHIFT ,。→ 之前唔使閂括號。' },
{ parts: [sp('M + A Conjg( C : . 2 5 Abs( Ans − Conjg( Ans ◢ Goto 2 :')], tip: '. 2 5 即係 0.25。◢ 之前唔使閂括號。每入一個頂點，呢句就出一次面積。' },
{ parts: [sp('Lbl 1 :'), { rep: ['A', 'B', 'C', 'D'] }], tip: '交點模式：四個點 P、Q、R、S。' },
{ parts: [sp('D − C → D : ( C − A ) ÷ D → C : ( B − A ) ÷ D → D :')] },
{ parts: [sp('X → Y : A + ( B − A ) ( C − Conjg( C ) ) ÷ ( D − Conjg( D → X')], tip: '先將上一個交點 X 搬去 Y，再將新交點存入 X。最尾唔使加 ◢。入完撳 MODE 返出去。' }
];
function flat(S) {
var t = [];
S.parts.forEach(function (p) { if (p.rep) p.rep.forEach(function (l) { t.push('?', '→', l, ':'); }); else t = t.concat(p); });
return t;
}
function codeOf(t) { return t.map(function (k) { return TOK[k][0]; }).join('').replace(/:(?=[^ ])/g, ': ').replace(/◢(?=[^ ])/g, '◢ ').replace(/ +/g, ' '); }
var total = 0, stm = [], cur0 = [];
STEPS.forEach(function (S) {
S.toks = flat(S); S.code = codeOf(S.toks); S.bytes = S.toks.length; total += S.bytes;
S.toks.forEach(function (k) { cur0.push(k); if (k === ':' || k === '◢') { stm.push(codeOf(cur0).trim()); cur0 = []; } });
});
if (cur0.length) stm.push(codeOf(cur0).trim());
window.AreaPage = { areaRun: areaRun, interRun: interRun, total: total, stm: stm, parsePt: parsePt, fmt: fmt };
if (typeof document === 'undefined') return;

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
var $ = function (id) { return document.getElementById(id); };
var KCLASS = { SHIFT: 'kc-shift', ALPHA: 'kc-alpha', Prog: 'kc-prog', MODE: 'kc-mode', EXE: 'kc-exe' };
function kc(k) { return '<kbd class="kc' + (KCLASS[k] ? ' ' + KCLASS[k] : '') + '">' + esc(k) + '</kbd>'; }
function tex(el) {
if (window.renderMathInElement) window.renderMathInElement(el, { delimiters: [{ left: '$', right: '$', display: false }], throwOnError: false, output: 'mathml' });
}

document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = total; });
$('keymap').innerHTML = ['A', 'B', 'C', 'D', 'X', 'Y', 'M'].map(function (l) { return '<div class="km"><span class="let">' + l + '</span>' + kc(LETKEY[l]) + '</div>'; }).join('');
function grp(k) { return '<span class="grp"><span class="glab">' + esc(TOK[k][0]) + '</span><span class="kseq">' + TOK[k][1].map(kc).join('') + '</span></span>'; }
function keysHTML(S) {
return S.parts.map(function (p) {
if (!p.rep) return '<div class="keys">' + p.map(grp).join('') + '</div>';
var g = grp('?') + grp('→') + '<span class="grp"><span class="glab">字母</span><span class="kseq">' + kc('ALPHA') + '<kbd class="kc kc-blank">字母鍵</kbd></span></span>' + grp(':');
var ls = p.rep.map(function (l) { return '<span class="letter"><b>' + l + '</b>' + kc('ALPHA') + kc(LETKEY[l]) + '</span>'; }).join('');
var note = p.rep.length > 1 ? '同一組鍵撳 ' + p.rep.length + ' 次，字母順序係 ' + p.rep.join('、') : '字母係 ' + p.rep[0];
return '<div class="rep"><p class="rep-note">' + note + '</p><div class="keys">' + g + '</div><div class="letters">' + ls + '</div></div>';
}).join('');
}

var linesEl = $('lines'), done = STEPS.map(function () { return false; });
try { var sv = JSON.parse(localStorage.getItem('area.steps') || 'null'); if (Array.isArray(sv) && sv.length === STEPS.length) done = sv.map(Boolean); } catch (e) { }
function save() { try { localStorage.setItem('area.steps', JSON.stringify(done)); } catch (e) { } }
linesEl.innerHTML = STEPS.map(function (S, i) {
return '<li class="line" data-i="' + i + '"><label class="tick"><input type="checkbox" aria-label="第 ' + (i + 1) + ' 組入咗"><span></span></label>' +
'<div><div class="line-head"><span class="ln-no">' + String(i + 1).padStart(2, '0') + '</span><code class="ln-code">' + esc(S.code) + '</code><span class="ln-bytes">' + S.bytes + ' 步</span></div>' +
keysHTML(S) + (S.tip ? '<p class="tip">' + S.tip + '</p>' : '') + '</div></li>';
}).join('');
$('fullListing').textContent = stm.join(String.fromCharCode(10));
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

// ---------- calculator-screen walkthroughs ----------
// a run: { mode: 'I', pts: [{lab, z, typed}] } or { mode: 'A', pts: [...] }
var LETS_I = ['A', 'B', 'C', 'D'];
// the keys that type one point (CMPLX mode): digits, + - . / and i on the ENG key; X and Y are ALPHA keys
function typedKeys(t) {
if (t === 'X') return ['ALPHA', ')'];
if (t === 'Y') return ['ALPHA', ','];
var ks = [];
t.split('').forEach(function (c) { ks.push(c === 'i' ? 'ENG' : c === '-' ? '−' : c === '/' ? 'a b/c' : c); });
return ks;
}
function frames(runs) {
var f = [];
runs.forEach(function (r, ri) {
var run = '第 ' + (ri + 1) + ' 次行：' + r.title, labs = r.pts.map(function (p) { return p.lab; });
function add(o) { o.run = run; f.push(o); }
function ptWords(k, p) { return p.typed === 'X' || p.typed === 'Y' ? '第 ' + (k + 1) + ' 個點 ' + p.lab + '：之前計好嘅交點，已經存咗喺 ' + p.typed + '，直接撳 ALPHA ' + p.typed : '第 ' + (k + 1) + ' 個點 ' + p.lab + ' ' + ptStr(p.z) + '，入 ' + p.typed; }
add({ top: 'Prog', bot: '', keys: [['Prog', '程式位']], hint: '撳 Prog，再撳放咗呢個程式嗰格嘅數字。', hl: {} });
if (r.mode === 'I') {
add({ top: 'M?', bot: '1', keys: [['1'], ['EXE']], hint: 'M? 入 1：交點模式。程式會計直線 ' + labs[0] + labs[1] + ' 同直線 ' + labs[2] + labs[3] + ' 嘅交點。', hl: { lines: [[labs[0], labs[1]], [labs[2], labs[3]]] } });
r.pts.forEach(function (p, k) {
var hl = { cur: p.lab, pts: labs.slice(0, k + 1) };
if (k >= 1) hl.lines = [[labs[0], labs[1]]];
if (k >= 3) hl.lines.push([labs[2], labs[3]]);
add({ top: LETS_I[k] + '?', bot: p.typed, keys: [typedKeys(p.typed), ['EXE']], note: p.typed === 'X' || p.typed === 'Y' ? p.typed : '', hint: ptWords(k, p) + '。', hl: hl });
});
var X = interRun(r.pts[0].z, r.pts[1].z, r.pts[2].z, r.pts[3].z), both = [[labs[0], labs[1]], [labs[2], labs[3]]];
var hasY = Math.abs(X.im) > 1e-11;
add({ top: '', bot: fmt(X.re), ri: hasY, keys: hasY ? [['SHIFT', 'EXE']] : [], hint: r.res + ' 嘅 x = ' + fmt(X.re) + (fracStr(X.re) !== fmt(X.re) ? '（撳 a b/c 變分數 ' + fracStr(X.re) + '）' : '') + (hasY ? '；撳 SHIFT EXE 睇 y。' : '。' + r.res + ' = ' + ptStr(X) + '，已經存入 X' + (r.shift ? '，上一個交點搬咗去 Y' : '') + '。程式完。'), hl: { lines: both, res: r.res } });
if (hasY) add({ top: '', bot: fmt(X.im) + 'i', ri: true, keys: [], hint: r.res + ' 嘅 y = ' + fmt(X.im) + '。' + r.res + ' = ' + ptStr(X) + '，已經存入 X' + (r.shift ? '，上一個交點搬咗去 Y' : '') + '。程式完。', hl: { lines: both, res: r.res } });
} else {
var out = areaRun(r.pts.map(function (p) { return p.z; }));
add({ top: 'M?', bot: '0', keys: [['0'], ['EXE']], hint: 'M? 入 0：面積模式。沿周邊逐個入頂點：' + labs.join('、') + '。', hl: { poly: labs } });
r.pts.forEach(function (p, k) {
add({ top: (k === 0 ? 'A' : 'C') + '?', bot: p.typed, keys: [typedKeys(p.typed), ['EXE']], note: p.typed === 'X' || p.typed === 'Y' ? p.typed : '', hint: ptWords(k, p) + '。', hl: { cur: p.lab, pts: labs.slice(0, k + 1), poly: k >= 1 ? labs.slice(0, k + 1) : null } });
if (k > 0) {
var last = k === r.pts.length - 1, v = out[k - 1];
add({ top: '', bot: fmt(v), disp: true, keys: last ? [['AC']] : [['EXE']], hint: last ? r.res + ' = ' + fmt(v) + (fracStr(v) !== fmt(v) ? '（' + fracStr(v) + '）' : '') + '。最後一個頂點入咗，呢個就係答案，撳 AC 結束。' : '暫時面積 ' + fmt(v) + '，未入晒頂點，唔使理，撳 EXE 入下一點。', hl: { poly: labs.slice(0, k + 1) } });
}
});
}
});
f.push({ top: '', bot: '', keys: [], run: '完', hint: runs.final, hl: {} });
return f;
}
function keysHTML2(fr) {
if (!fr.keys || !fr.keys.length) return '<span class="nokeys">唔使撳，程式自己出答案。</span>';
return fr.keys.map(function (g, gi) { return (gi ? '<span class="then">然後</span>' : '') + '<span class="kseq">' + g.map(kc).join('') + '</span>' + (gi === 0 && fr.note ? '<span class="kn">（' + esc(fr.note) + '）</span>' : ''); }).join('');
}
function Stepper(o) { this.o = o; this.f = []; this.i = 0; }
Stepper.prototype.load = function (f) { this.f = f; this.i = 0; this.show(); };
Stepper.prototype.show = function () {
var o = this.o, fr = this.f[this.i]; if (!fr) return;
o.lcd.querySelector('.lcd-top').textContent = fr.top;
o.lcd.querySelector('.lcd-bot').textContent = fr.bot;
o.lcd.querySelector('[data-ind="disp"]').classList.toggle('on', !!fr.disp);
o.lcd.querySelector('[data-ind="ri"]').classList.toggle('on', !!fr.ri);
if (o.hint) o.hint.textContent = fr.hint;
if (o.count) o.count.textContent = '第 ' + (this.i + 1) + ' / ' + this.f.length + ' 步';
if (o.run) o.run.textContent = fr.run;
if (o.keys) o.keys.innerHTML = keysHTML2(fr);
if (o.prev) o.prev.disabled = this.i === 0;
if (o.next) o.next.disabled = this.i === this.f.length - 1;
if (o.onShow) o.onShow(fr);
};
Stepper.prototype.exe = function () { this.i = this.i < this.f.length - 1 ? this.i + 1 : 0; this.show(); };
Stepper.prototype.next = function () { if (this.i < this.f.length - 1) { this.i++; this.show(); } };
Stepper.prototype.prev = function () { if (this.i > 0) { this.i--; this.show(); } };
Stepper.prototype.restart = function () { this.i = 0; this.show(); };

function P(lab, re, im, typed) { return { lab: lab, z: cx(re, im), typed: typed }; }

// ---------- figures: original shape and stretched coordinate shape ----------
var FW = 340, FH = 228;
function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
// intersection of line pq and line rs (arrays [x, y])
function meet(p, q, r, s) {
var dx1 = q[0] - p[0], dy1 = q[1] - p[1], dx2 = s[0] - r[0], dy2 = s[1] - r[1], den = dx1 * dy2 - dy1 * dx2;
var t = ((r[0] - p[0]) * dy2 - (r[1] - p[1]) * dx2) / den;
return [p[0] + dx1 * t, p[1] + dy1 * t];
}
// original shapes (screen coordinates, y downwards), every point from the ratios in the question
function origTri() {
var A = [104, 30], B = [24, 190], C = [314, 190];
var D = lerp(B, C, 3 / 5), E = lerp(A, C, 2 / 3), F = meet(A, D, B, E);
return { A: A, B: B, C: C, D: D, E: E, F: F };
}
function origPara() {
var B = [22, 190], C = [196, 190], A = [74, 52], D = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]];
var E = lerp(A, B, 1 / 2), F = lerp(B, C, 5 / 3), G = meet(E, F, B, D), H = meet(E, F, C, D);
return { A: A, B: B, C: C, D: D, E: E, F: F, G: G, H: H };
}
function origTrap() {
var B = [22, 190], C = [318, 190], A = [66, 36], D = [A[0] + (C[0] - B[0]) * 2 / 5, A[1]];
var E = lerp(D, C, 1 / 3), P = meet(A, C, B, E);
return { A: A, B: B, C: C, D: D, E: E, P: P };
}
// stretched shape: the coordinate figure fitted into the same frame (x and y scaled separately)
function stretchPts(pts) {
var xs = [], ys = [], S = {};
Object.keys(pts).forEach(function (k) { xs.push(pts[k][0]); ys.push(pts[k][1]); });
var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
var bx0 = 72, bx1 = 292, by0 = 40, by1 = 190;
Object.keys(pts).forEach(function (k) { S[k] = [bx0 + (pts[k][0] - x0) / (x1 - x0) * (bx1 - bx0), by1 - (pts[k][1] - y0) / (y1 - y0) * (by1 - by0)]; });
S.O = [bx0 - x0 / (x1 - x0) * (bx1 - bx0), by1 + y0 / (y1 - y0) * (by1 - by0)];
return S;
}
function mkModel(fig, orig) {
var S = stretchPts(fig.pts), O = S.O; delete S.O;
var co = {};
Object.keys(fig.pts).forEach(function (k) { co[k] = fig.store[k] ? '(' + fig.store[k] + ')' : ptStr(cx(fig.pts[k][0], fig.pts[k][1])); });
return { O: orig, S: S, org: O, math: fig.pts, lines: fig.lines, fill: fig.fill, lab: fig.lab, co: co, aria: fig.aria };
}
function at(m, k, t) { var o = m.O[k], s = m.S[k]; return [o[0] + (s[0] - o[0]) * t, o[1] + (s[1] - o[1]) * t]; }
function f1(v) { return v.toFixed(1); }
function pstr(m, names, t) { return names.map(function (k) { var p = at(m, k, t); return f1(p[0]) + ',' + f1(p[1]); }).join(' '); }
// t = 0 original, t = 1 stretched; opt.hl = highlight spec of a walkthrough step
function figSVG(m, t, opt) {
opt = opt || {};
var g = '', end = t >= 0.999, ax = Math.max(0, Math.min(1, (t - 0.85) / 0.15));
if (opt.axes && ax > 0) {
var o = m.org;
g += '<g class="axes" style="opacity:' + ax.toFixed(2) + '"><line x1="' + f1(o[0] - 10) + '" y1="' + f1(o[1]) + '" x2="' + f1(FW - 10) + '" y2="' + f1(o[1]) + '"/><line x1="' + f1(o[0]) + '" y1="' + f1(o[1] + 10) + '" x2="' + f1(o[0]) + '" y2="22"/>' +
'<path d="M' + f1(FW - 16) + ',' + f1(o[1] - 4) + ' L' + f1(FW - 8) + ',' + f1(o[1]) + ' L' + f1(FW - 16) + ',' + f1(o[1] + 4) + '"/><path d="M' + f1(o[0] - 4) + ',30 L' + f1(o[0]) + ',22 L' + f1(o[0] + 4) + ',30"/>' +
'<text class="axn" x="' + f1(FW - 14) + '" y="' + f1(o[1] - 9) + '">x</text><text class="axn" x="' + f1(o[0] + 9) + '" y="31">y</text></g>';
}
m.fill.forEach(function (poly) {
if (poly.hole) g += '<path class="' + poly.c + '" fill-rule="evenodd" d="M' + pstr(m, poly.p, t).replace(/ /g, 'L') + 'ZM' + pstr(m, poly.hole, t).replace(/ /g, 'L') + 'Z"/>';
else g += '<polygon class="' + poly.c + '" points="' + pstr(m, poly.p, t) + '"/>';
});
m.lines.forEach(function (l) { g += '<polyline class="ln" points="' + pstr(m, l, t) + '"/>'; });
var h = opt.hl;
if (h) {
if (h.poly && h.poly.length >= 3) g += '<polygon class="hl-poly" points="' + pstr(m, h.poly, t) + '"/>';
else if (h.poly && h.poly.length === 2) g += '<polyline class="hl-line" points="' + pstr(m, h.poly, t) + '"/>';
(h.lines || []).forEach(function (l) { var a = at(m, l[0], t), b = at(m, l[1], t); g += '<line class="hl-line" x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '"/>'; });
}
Object.keys(m.O).forEach(function (k) { var p = at(m, k, t); g += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="3"/>'; });
if (h) {
(h.pts || []).forEach(function (k) { var p = at(m, k, t); g += '<circle class="hl-dot" cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="5"/>'; });
[h.cur, h.res].forEach(function (k) { if (!k) return; var p = at(m, k, t); g += '<circle class="hl-ring' + (k === h.res ? ' res' : '') + '" cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="10"/>'; });
}
Object.keys(m.O).forEach(function (k) {
var p = at(m, k, t), L = m.lab[k], ang = (L[0] + (L[1] - L[0]) * t) * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang);
var cs = end && opt.coords ? m.co[k] : '', w = 8.6 * k.length + (cs ? 6.8 * (cs.length + 1) : 0), d = 6 + Math.abs(c) * w / 2 + Math.abs(s) * 7;
var x = Math.max(w / 2 + 2, Math.min(FW - w / 2 - 2, p[0] + c * d)), y = p[1] + s * d + 5;
g += '<text x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="middle">' + k + (cs ? '<tspan class="co"> ' + esc(cs) + '</tspan>' : '') + '</text>';
});
return '<svg viewBox="0 0 ' + FW + ' ' + FH + '" role="img" aria-label="' + esc(m.aria) + '">' + g + '</svg>';
}

var Fq = interRun(cx(0, 3), cx(9), cx(0), cx(10, 1));
var Gq = interRun(cx(0, 1), cx(5), cx(0), cx(3, 2)), Hq = interRun(cx(0, 1), cx(5), cx(3), cx(3, 2));
var Pq = interRun(cx(0, 6), cx(15), cx(0), cx(9, 4));
var EX = [
{
tag: '三角形入面兩條線相交',
en: 'In the figure, $BDC$, $AEC$, $AFD$ and $BFE$ are straight lines. $BD : DC = 3 : 2$ and $AE : EC = 2 : 1$. If the area of the quadrilateral $FDCE$ is $57\\ \\text{cm}^2$, find the area of $\\triangle ABF$.',
zh: '圖中 $BDC$、$AEC$、$AFD$ 及 $BFE$ 均為直線。$BD : DC = 3 : 2$，$AE : EC = 2 : 1$。若四邊形 $FDCE$ 的面積為 $57\\ \\text{cm}^2$，求 $\\triangle ABF$ 的面積。',
leg: ['已知：四邊形 $FDCE$', '要求：$\\triangle ABF$'],
fig: { pts: { A: [0, 3], B: [0, 0], C: [15, 0], D: [9, 0], E: [10, 1], F: [Fq.re, Fq.im] }, store: { F: 'X' }, lines: [['A', 'B', 'C', 'A'], ['A', 'D'], ['B', 'E']], fill: [{ c: 'f1', p: ['F', 'D', 'C', 'E'] }, { c: 'f2', p: ['A', 'B', 'F'] }],
lab: { A: [-90, -180], B: [135, 90], C: [45, 90], D: [90, 90], E: [-20, -30], F: [-60, -60] }, aria: '三角形 ABC，D 喺 BC 上，E 喺 AC 上，AD 同 BE 相交於 F' },
orig: origTri(),
setup: '$\\triangle ABC$ 當直角三角形擺。$BD : DC = 3 : 2$ 共 5 份，$AE : EC = 2 : 1$ 共 3 份，所以 $BC$ 揀 15，高揀 3：$B = 0$、$D = 9$、$C = 15$、$A = 3i$。$E$ 由 $A$ 行去 $C$ 嘅 $\\tfrac23$，即 $(10,\\ 1)$，入 $10 + i$。行三次程式：',
runs: [
{ title: '交點 F', mode: 'I', res: 'F', pts: [P('A', 0, 3, '3i'), P('D', 9, 0, '9'), P('B', 0, 0, '0'), P('E', 10, 1, '10+i')] },
{ title: '面積 FDCE', mode: 'A', res: 'FDCE', pts: [P('F', Fq.re, Fq.im, 'X'), P('D', 9, 0, '9'), P('C', 15, 0, '15'), P('E', 10, 1, '10+i')] },
{ title: '面積 ABF', mode: 'A', res: '△ABF', pts: [P('A', 0, 3, '3i'), P('B', 0, 0, '0'), P('F', Fq.re, Fq.im, 'X')] }
],
ans: '$135\\ \\text{cm}^2$',
work: '程式出 $FDCE = \\tfrac{57}{13}$、$\\triangle ABF = \\tfrac{135}{13}$，所以 $\\triangle ABF = 57 \\times \\dfrac{135/13}{57/13} = 135\\ \\text{cm}^2$。'
},
{
tag: '平行四邊形入面一條線穿過',
en: '$ABCD$ is a parallelogram. $E$ is the mid-point of $AB$. $F$ is a point on $BC$ produced such that $BC : CF = 3 : 2$. $EF$ cuts $BD$ and $CD$ at $G$ and $H$ respectively. If the area of $\\triangle HCF$ is $52\\ \\text{cm}^2$, find the area of the quadrilateral $AEGD$.',
zh: '$ABCD$ 為平行四邊形。$E$ 為 $AB$ 的中點。$F$ 為 $BC$ 延線上的一點，使得 $BC : CF = 3 : 2$。$EF$ 分別與 $BD$ 及 $CD$ 相交於 $G$ 及 $H$。若 $\\triangle HCF$ 的面積為 $52\\ \\text{cm}^2$，求四邊形 $AEGD$ 的面積。',
leg: ['已知：$\\triangle HCF$', '要求：四邊形 $AEGD$'],
fig: { pts: { A: [0, 2], B: [0, 0], C: [3, 0], D: [3, 2], E: [0, 1], F: [5, 0], G: [Gq.re, Gq.im], H: [Hq.re, Hq.im] }, store: { G: 'Y', H: 'X' }, lines: [['A', 'B', 'F'], ['B', 'D'], ['A', 'D', 'C'], ['E', 'F']], fill: [{ c: 'f2', p: ['A', 'E', 'G', 'D'] }, { c: 'f1', p: ['H', 'C', 'F'] }],
lab: { A: [-135, -180], B: [135, 90], C: [90, 90], D: [-45, -45], E: [180, 180], F: [45, 90], G: [90, 90], H: [-30, -30] }, aria: '平行四邊形 ABCD，E 係 AB 中點，F 喺 BC 延線上，EF 交 BD 於 G、交 CD 於 H' },
orig: origPara(),
setup: '平行四邊形當長方形擺。$BC : CF = 3 : 2$，所以 $B = 0$、$C = 3$、$F = 5$；$E$ 係中點，高揀 2：$A = 2i$、$D = 3 + 2i$、$E = i$。$G$、$H$ 兩個交點都要計，第二次計嗰陣 $G$ 會自動搬去 Y：',
runs: [
{ title: '交點 G', mode: 'I', res: 'G', pts: [P('E', 0, 1, 'i'), P('F', 5, 0, '5'), P('B', 0, 0, '0'), P('D', 3, 2, '3+2i')] },
{ title: '交點 H', mode: 'I', res: 'H', shift: true, pts: [P('E', 0, 1, 'i'), P('F', 5, 0, '5'), P('C', 3, 0, '3'), P('D', 3, 2, '3+2i')] },
{ title: '面積 AEGD', mode: 'A', res: 'AEGD', pts: [P('A', 0, 2, '2i'), P('E', 0, 1, 'i'), P('G', Gq.re, Gq.im, 'Y'), P('D', 3, 2, '3+2i')] },
{ title: '面積 HCF', mode: 'A', res: '△HCF', pts: [P('H', Hq.re, Hq.im, 'X'), P('C', 3, 0, '3'), P('F', 5, 0, '5')] }
],
ans: '$315\\ \\text{cm}^2$',
work: '程式出 $AEGD = \\tfrac{63}{26}$、$\\triangle HCF = 0.4$，所以 $AEGD = 52 \\times \\dfrac{63/26}{0.4} = 315\\ \\text{cm}^2$。'
},
{
tag: '梯形入面對角線同斜線',
en: 'In the figure, $ABCD$ is a trapezium with $AD \\parallel BC$ and $AD : BC = 2 : 5$. $E$ is a point on $CD$ such that $DE : EC = 1 : 2$. $AC$ and $BE$ intersect at $P$. If the area of $\\triangle ABP$ is $45\\ \\text{cm}^2$, find the area of the trapezium $ABCD$.',
zh: '圖中 $ABCD$ 為梯形，其中 $AD \\parallel BC$ 及 $AD : BC = 2 : 5$。$E$ 為 $CD$ 上的一點，使得 $DE : EC = 1 : 2$。$AC$ 與 $BE$ 相交於 $P$。若 $\\triangle ABP$ 的面積為 $45\\ \\text{cm}^2$，求梯形 $ABCD$ 的面積。',
leg: ['已知：$\\triangle ABP$', '要求：梯形 $ABCD$（藍色加埋琥珀色）'],
fig: { pts: { A: [0, 6], B: [0, 0], C: [15, 0], D: [6, 6], E: [9, 4], P: [Pq.re, Pq.im] }, store: { P: 'X' }, lines: [['A', 'B', 'C', 'D', 'A'], ['A', 'C'], ['B', 'E']], fill: [{ c: 'f2', p: ['A', 'B', 'C', 'D'], hole: ['A', 'B', 'P'] }, { c: 'f1', p: ['A', 'B', 'P'] }],
lab: { A: [-135, -180], B: [135, 90], C: [45, 90], D: [-45, -45], E: [0, -20], P: [90, 180] }, aria: '梯形 ABCD，AD 平行 BC，E 喺 CD 上，AC 同 BE 相交於 P' },
orig: origTrap(),
setup: '梯形可以擺成直角梯形，面積比唔變。$AD = 6$、$BC = 15$（2 : 5），高揀 6：$B = 0$、$C = 15$、$A = 6i$、$D = 6 + 6i$。$E$ 由 $D$ 行去 $C$ 嘅 $\\tfrac13$，即 $(9,\\ 4)$，入 $9 + 4i$。',
runs: [
{ title: '交點 P', mode: 'I', res: 'P', pts: [P('A', 0, 6, '6i'), P('C', 15, 0, '15'), P('B', 0, 0, '0'), P('E', 9, 4, '9+4i')] },
{ title: '面積 ABP', mode: 'A', res: '△ABP', pts: [P('A', 0, 6, '6i'), P('B', 0, 0, '0'), P('P', Pq.re, Pq.im, 'X')] },
{ title: '面積 ABCD', mode: 'A', res: 'ABCD', pts: [P('A', 0, 6, '6i'), P('B', 0, 0, '0'), P('C', 15, 0, '15'), P('D', 6, 6, '6+6i')] }
],
ans: '$133\\ \\text{cm}^2$',
work: '程式出 $\\triangle ABP = \\tfrac{405}{19}$、梯形 $ABCD = 63$，所以梯形 $= 45 \\times \\dfrac{63}{405/19} = 133\\ \\text{cm}^2$。'
}
];
// fill the last line of each example from the program itself (no hand-typed numbers)
EX.forEach(function (ex) {
var vals = [], mem = {};
ex.runs.forEach(function (r) {
if (r.mode === 'I') { var X = interRun(r.pts[0].z, r.pts[1].z, r.pts[2].z, r.pts[3].z); if (mem.X) mem.Y = mem.X; mem.X = X; }
else vals.push(areaRun(r.pts.map(function (p) { return p.z; })).pop());
});
ex.vals = vals;
ex.m = mkModel(ex.fig, ex.orig);
});
window.AreaPage.figs = EX.map(function (ex) { return { math: ex.fig.pts, orig: ex.orig, str: ex.m.S }; });

var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
function reduced() { return !!(RM && RM.matches); }
var exlist = $('exlist'), exSt = [], exT = [], exRaf = [];
exlist.innerHTML = EX.map(function (ex, i) {
return '<article class="ex" data-i="' + i + '"><div class="ex-head"><span class="ex-no">例 ' + (i + 1) + '</span><span class="ex-tag">' + ex.tag + '</span></div>' +
'<p class="ex-q" lang="en">' + ex.en + '</p><p class="ex-q ex-zh">' + ex.zh + '</p>' +
'<div class="fig fig-q" data-fig="q">' + figSVG(ex.m, 0, {}) + '</div>' +
'<p class="fig-leg"><span><i class="sw f1"></i>' + ex.leg[0] + '</span><span><i class="sw f2"></i>' + ex.leg[1] + '</span></p>' +
'<div class="ex-btns"><button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exin' + i + '" data-p="in">點樣入</button>' +
'<button class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="exans' + i + '" data-p="ans">睇答案</button></div>' +
'<div class="ex-panel" id="exin' + i + '" hidden>' +
'<h4 class="sub">第一步：拉直，擺坐標</h4>' +
'<div class="fig fig-s" data-fig="s"></div>' +
'<div class="fig-ctl"><button class="btn btn-ink" type="button" data-act="stretch">睇拉直</button><input class="rng" type="range" min="0" max="100" value="0" step="1" data-act="range" aria-label="拉直程度，左邊係原圖，右邊係拉直後"></div>' +
'<p class="note fig-cap">拉直，即係將成個圖當橡皮膠咁拉：每個點沿直線郁去擺坐標嘅位置，原本喺同一條線上嘅點依然喺同一條線上，所有面積比都唔變。所以用拉直後嘅圖計出嚟嘅比例，同原圖一樣。括號入面係你要入計數機嘅數；<span class="mono">(X)</span>、<span class="mono">(Y)</span> 即係程式計出嚟、存咗喺 X、Y 嘅交點。</p>' +
'<p>' + ex.setup + '</p>' +
'<ol class="runs">' + ex.runs.map(function (r) { return '<li><b>' + r.title + '</b>：M? 入 ' + (r.mode === 'I' ? '1' : '0') + '，再入 ' + r.pts.map(function (p) { return '<code>' + esc(p.typed) + '</code>'; }).join('、') + '</li>'; }).join('') + '</ol>' +
'<h4 class="sub">第二步：逐步撳</h4>' +
'<div class="walk"><div class="walk-head"><span class="walk-no step-count" aria-live="polite"></span><span class="walk-run"></span>' +
'<span class="walk-nav"><button class="btn btn-ghost" type="button" data-act="prev">上一步</button><button class="btn btn-ink" type="button" data-act="next">下一步</button><button class="btn btn-ghost" type="button" data-act="restart">由頭再嚟</button></span></div>' +
'<div class="walk-grid"><div class="walk-main">' +
'<p class="walk-lab">你撳</p><div class="walk-keys"></div>' +
'<p class="walk-lab">螢幕顯示</p><div class="device ex-device"><div class="lcd"><div class="lcd-ind"><span data-ind="disp">Disp</span><span data-ind="ri">R⇔I</span></div><div class="lcd-top"></div><div class="lcd-bot"></div></div></div>' +
'<p class="note step-hint" aria-live="polite"></p></div>' +
'<div class="fig fig-w" data-fig="w"></div></div></div></div>' +
'<div class="ex-panel" id="exans' + i + '" hidden><div class="ans"><h4>答案</h4><p>' + ex.ans + '</p><p class="work">' + ex.work + '</p></div></div></article>';
}).join('');
function drawS(i) { var art = exlist.children[i], v = Math.round(exT[i] * 100); art.querySelector('[data-fig="s"]').innerHTML = figSVG(EX[i].m, exT[i], { axes: true, coords: true }); art.querySelector('.rng').value = v; }
function stopAnim(i) { if (exRaf[i]) { cancelAnimationFrame(exRaf[i]); exRaf[i] = 0; } }
function play(i) {
stopAnim(i);
if (reduced()) { exT[i] = 1; drawS(i); return; }
var t0 = null, from = exT[i] >= 0.999 ? 0 : exT[i], dur = 2200 * (1 - from) + 400;
function step(ts) {
if (t0 === null) t0 = ts;
var u = Math.min(1, (ts - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
exT[i] = from + (1 - from) * e; drawS(i);
exRaf[i] = u < 1 ? requestAnimationFrame(step) : 0;
}
exT[i] = from; drawS(i); exRaf[i] = requestAnimationFrame(step);
}
exlist.querySelectorAll('.ex').forEach(function (art, i) {
exT[i] = 0; drawS(i);
var runs = EX[i].runs.slice(); runs.final = '完。答案：' + EX[i].ans.replace(/[$]/g, '').replace('\\ \\text{cm}^2', ' cm²');
var wf = art.querySelector('[data-fig="w"]');
exSt[i] = new Stepper({ lcd: art.querySelector('.lcd'), hint: art.querySelector('.step-hint'), count: art.querySelector('.step-count'), run: art.querySelector('.walk-run'), keys: art.querySelector('.walk-keys'), prev: art.querySelector('[data-act="prev"]'), next: art.querySelector('[data-act="next"]'),
onShow: function (fr) { wf.innerHTML = figSVG(EX[i].m, 1, { coords: true, axes: true, hl: fr.hl }); } });
exSt[i].load(frames(runs));
var rng = art.querySelector('.rng');
rng.addEventListener('input', function () { stopAnim(i); exT[i] = rng.value / 100; drawS(i); });
art.addEventListener('click', function (e) {
var b = e.target.closest('button'); if (!b) return;
if (b.dataset.p) {
var open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(open)); $(b.getAttribute('aria-controls')).hidden = !open;
if (open && b.dataset.p === 'in' && !art.dataset.played) { art.dataset.played = '1'; play(i); }
} else if (b.dataset.act === 'stretch') play(i);
else if (b.dataset.act === 'next') exSt[i].next(); else if (b.dataset.act === 'prev') exSt[i].prev(); else if (b.dataset.act === 'restart') exSt[i].restart();
});
});

(function () {
var st = new Stepper({ lcd: $('heroLcd') });
var runs = EX[0].runs.slice(0, 1); runs.final = 'F 存咗入 X';
st.load(frames(runs).filter(function (f) { return f.top !== 'Prog'; }));
var timer;
function tick() { st.exe(); $('heroCap').textContent = st.f[st.i].top === '' ? 'F = (90/13, 9/13)，已存入 X' : 'AD 同 BE 嘅交點 F'; timer = setTimeout(tick, st.f[st.i].top === '' ? 2600 : 900); }
timer = setTimeout(tick, 1200);
})();

// ---------- try it ----------
var mem = {};
function showMem() { $('tryMem').innerHTML = ['X', 'Y'].map(function (k) { return '<span><b>' + k + '</b> = ' + (mem[k] ? esc(ptStr(mem[k])) : '（未有）') + '</span>'; }).join(''); }
function bad(el, on) { el.classList.toggle('bad', on); }
$('tryInter').addEventListener('click', function () {
var ins = Array.prototype.slice.call(document.querySelectorAll('#interGrid input')), z = [], ok = true;
ins.forEach(function (el) { try { z.push(parsePt(el.value, mem)); bad(el, false); } catch (e) { ok = false; bad(el, true); } });
var out = $('interOut');
if (!ok) { out.innerHTML = '<p class="err-msg">有格睇唔明。可以入 3、−2、1/3、4i、3+2i、10/3−i，或者 X、Y。</p>'; return; }
var X;
try { X = interRun(z[0], z[1], z[2], z[3]); if (!isFinite(X.re) || !isFinite(X.im)) throw new Error('math'); }
catch (e) { out.innerHTML = '<p class="err-msg">計數機會出 <b>Math ERROR</b>：兩條線平行，或者同一條線嘅兩點重複。</p>'; return; }
if (mem.X) mem.Y = mem.X; mem.X = X; showMem();
out.innerHTML = '<p class="res-big">交點 = <b>' + esc(ptStr(X)) + '</b></p><p class="note">計數機出 ' + esc(zs(X)) + '，已存入 X' + (mem.Y ? '，上一個交點喺 Y' : '') + '。</p>';
});
$('tryArea').addEventListener('click', function () {
var el = $('areaIn'), out = $('areaOut'), parts = el.value.split(/[,，、]/).map(function (s) { return s.trim(); }).filter(Boolean), z = [];
try { parts.forEach(function (s) { z.push(parsePt(s, mem)); }); bad(el, false); }
catch (e) { bad(el, true); out.innerHTML = '<p class="err-msg">有頂點睇唔明。用逗號分隔，例如 <code>3i, 0, X</code>；X、Y 要先計交點先有。</p>'; return; }
if (z.length < 3) { bad(el, true); out.innerHTML = '<p class="err-msg">最少要 3 個頂點。</p>'; return; }
var a = areaRun(z), last = a[a.length - 1];
out.innerHTML = '<p class="res-big">面積 = <b>' + esc(fmt(last)) + '</b>' + (fracStr(last) !== fmt(last) ? '（' + esc(fracStr(last)) + '）' : '') + '</p>' +
'<p class="note">計數機每入一個頂點出一次：' + a.map(function (v) { return esc(fmt(v)); }).join('、') + '。最後嗰個先係答案。</p>';
});
$('tryClear').addEventListener('click', function () { mem = {}; showMem(); $('interOut').innerHTML = ''; $('areaOut').innerHTML = ''; });
showMem();
tex(document.body);
})();

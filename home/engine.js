// fx-50FH II engine for the home page simulator (from the original simulator source, with DRG units, Norm/Fix/Sci statements and step counting added).
(function () {
'use strict';
// fx-50FH engine v4

// ---------- complex ----------
const C = (re, im = 0) => ({ re, im });
const MathErr = () => { const e = new Error('Math ERROR'); e.calc = 'Math ERROR'; return e; };
const SynErr = () => { const e = new Error('Syntax ERROR'); e.calc = 'Syntax ERROR'; return e; };
const GoErr = () => { const e = new Error('Go ERROR'); e.calc = 'Go ERROR'; return e; };

function chk(z) {
  if (!isFinite(z.re) || !isFinite(z.im)) throw MathErr();
  if (Math.abs(z.re) >= 1e100 || Math.abs(z.im) >= 1e100) throw MathErr();
  return z;
}
const cadd = (a, b) => C(a.re + b.re, a.im + b.im);
const csub = (a, b) => C(a.re - b.re, a.im - b.im);
const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
function cdiv(a, b) {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) throw MathErr();
  return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}
const cneg = (a) => C(-a.re, -a.im);
function cpowInt(a, n) {
  if (n < 0) return cdiv(C(1), cpowInt(a, -n));
  let r = C(1), b = a;
  while (n > 0) { if (n & 1) r = cmul(r, b); b = cmul(b, b); n >>= 1; }
  return r;
}
function cpow(a, b) {
  if (a.im === 0 && b.im === 0) {
    if (a.re < 0 && !Number.isInteger(b.re)) throw MathErr();
    if (a.re === 0 && b.re <= 0) throw MathErr();
    return C(Math.pow(a.re, b.re));
  }
  if (b.im === 0 && Number.isInteger(b.re)) {
    if (a.re === 0 && a.im === 0 && b.re <= 0) throw MathErr();
    return cpowInt(a, b.re);
  }
  const r = Math.hypot(a.re, a.im);
  if (r === 0) throw MathErr();
  const th = Math.atan2(a.im, a.re);
  const lr = Math.log(r);
  const ex = b.re * lr - b.im * th;
  const ey = b.re * th + b.im * lr;
  const m = Math.exp(ex);
  return C(m * Math.cos(ey), m * Math.sin(ey));
}
const realOnly = (z) => { if (z.im !== 0) throw MathErr(); return z.re; };

// ---------- display setting ----------
let DISPSET = { kind: 'Norm', n: 1 };
function setDisp(kind, n) { DISPSET = { kind, n }; }
function getDisp() { return DISPSET; }

// ---------- angle ----------
const angFac = (ang) => (ang === 'D' ? Math.PI / 180 : ang === 'G' ? Math.PI / 200 : 1);

// ---------- tokenizer ----------
const KWLIST = [
  'Norm', 'Fix', 'Sci',
  'WhileEnd', 'FreqOff', 'FreqOn', 'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹',
  'sin⁻¹', 'cos⁻¹', 'tan⁻¹',
  'Σx²', 'Σy²', 'Σxy', 'Σx', 'Σy', 'maxX', 'maxY', 'minX', 'minY',
  'While', 'IfEnd', 'Conjg', 'Break', 'Ran#',
  'sinh', 'cosh', 'tanh', 'sqrt', 'cbrt', 'Goto', 'Step', 'Next', 'Then', 'Else',
  'Abs', 'arg', 'nPr', 'nCr', 'Pol', 'Rec', 'Rnd', 'Lbl', 'For', 'Ans', 'sin', 'cos', 'tan', 'log', 'xrt',
  'If', 'To', 'ln', 'DT', 'n',
];
const REGSET = new Set(['Σx²', 'Σy²', 'Σxy', 'Σx', 'Σy', 'maxX', 'maxY', 'minX', 'minY', 'n']);
const FNS = new Set(['Conjg', 'Abs', 'arg', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'sin⁻¹', 'cos⁻¹', 'tan⁻¹', 'sinh', 'cosh', 'tanh', 'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹', 'ln', 'log', 'Pol', 'Rec', 'Rnd']);
const STRUCT = new Set(['WhileEnd', 'While', 'IfEnd', 'If', 'Then', 'Else', 'Break', 'Goto', 'Lbl', 'For', 'To', 'Step', 'Next']);

function tokenize(src) {
  let s = String(src)
    .replace(/³√/g, 'cbrt')      // ³√
    .replace(/[ˣx]√/g, 'xrt')     // ˣ√ or x√
    .replace(/√/g, 'sqrt')
    .replace(/[−‐–—－]/g, '-')
    .replace(/[×]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/->/g, '→')
    .replace(/=>/g, '⇒')
    .replace(/!=/g, '≠')
    .replace(/>=/g, '≥')
    .replace(/<=/g, '≤');
  const toks = [];
  let p = 0;
  while (p < s.length) {
    const ch = s[p];
    if (ch === ' ' || ch === '\t' || ch === '\r') { p++; continue; }
    if (ch === '\n' || ch === ':') { toks.push({ k: 'sep' }); p++; continue; }
    if (ch === '◢') { toks.push({ k: 'disp' }); p++; continue; }
    if (ch === '?') { toks.push({ k: 'q' }); p++; continue; }
    if (ch === '→') { toks.push({ k: 'sto' }); p++; continue; }
    if (ch === '⇒') { toks.push({ k: 'imp' }); p++; continue; }
    if (s.startsWith('⁻¹', p)) { toks.push({ k: 'inv' }); p += 2; continue; } // ⁻¹
    if (ch === '²') { toks.push({ k: 'sq' }); p++; continue; }
    if (ch === '³') { toks.push({ k: 'cube' }); p++; continue; }
    if (ch === '!') { toks.push({ k: 'bang' }); p++; continue; }
    if (ch === '%') { toks.push({ k: 'pct' }); p++; continue; }
    if (ch === '˚') { toks.push({ k: 'dms' }); p++; continue; } // ˚ (°′″ key)
    if (ch === '°') { toks.push({ k: 'drg', u: 'D' }); p++; continue; } // ° (DRG▸ 1)
    if (ch === 'ʳ') { toks.push({ k: 'drg', u: 'R' }); p++; continue; } // ʳ (DRG▸ 2)
    if (ch === 'ᵍ') { toks.push({ k: 'drg', u: 'G' }); p++; continue; } // ᵍ (DRG▸ 3)
    if (ch === '⌟') { toks.push({ k: 'frac' }); p++; continue; } // ⌟
    if (ch === ',') { toks.push({ k: 'comma' }); p++; continue; }
    if (ch === ';') { toks.push({ k: 'semi' }); p++; continue; }
    if ('+-*/^'.includes(ch)) { toks.push({ k: 'op', v: ch }); p++; continue; }
    if (ch === '(') { toks.push({ k: 'lp' }); p++; continue; }
    if (ch === ')') { toks.push({ k: 'rp' }); p++; continue; }
    if (ch === '=') { toks.push({ k: 'cmp', v: '=' }); p++; continue; }
    if (ch === '≠') { toks.push({ k: 'cmp', v: '≠' }); p++; continue; }
    if (ch === '>') { toks.push({ k: 'cmp', v: '>' }); p++; continue; }
    if (ch === '<') { toks.push({ k: 'cmp', v: '<' }); p++; continue; }
    if (ch === '≥') { toks.push({ k: 'cmp', v: '≥' }); p++; continue; }
    if (ch === '≤') { toks.push({ k: 'cmp', v: '≤' }); p++; continue; }
    const numM = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(p));
    if (numM) { toks.push({ k: 'num', v: parseFloat(numM[0]), raw: numM[0] }); p += numM[0].length; continue; }
    let kwHit = null;
    for (const kw of KWLIST) { if (s.startsWith(kw, p)) { kwHit = kw; break; } }
    if (kwHit) {
      if (kwHit === 'Ans') toks.push({ k: 'ans' });
      else if (kwHit === 'DT') toks.push({ k: 'dtk' });
      else if (REGSET.has(kwHit)) toks.push({ k: 'reg', v: kwHit });
      else if (kwHit === 'Ran#') toks.push({ k: 'ran' });
      else if (kwHit === 'nPr') toks.push({ k: 'npr' });
      else if (kwHit === 'nCr') toks.push({ k: 'ncr' });
      else if (kwHit === 'xrt') toks.push({ k: 'xrt' });
      else if (FNS.has(kwHit)) toks.push({ k: 'fn', v: kwHit });
      else toks.push({ k: 'kw', v: kwHit });
      p += kwHit.length; continue;
    }
    if (ch === 'ᴇ' || ch === 'E') { toks.push({ k: 'ee' }); p++; continue; }
    if (/[ABCDXYM]/.test(ch)) { toks.push({ k: 'id', v: ch }); p++; continue; }
    if (ch === 'i') { toks.push({ k: 'i' }); p++; continue; }
    if (ch === 'e') { toks.push({ k: 'num', v: Math.E, raw: 'e' }); p++; continue; }
    if (ch === 'π') { toks.push({ k: 'num', v: Math.PI, raw: 'pi' }); p++; continue; }
    throw SynErr();
  }
  return toks;
}

// ---------- parser ----------
const startsAtom = (t) => t && (t.k === 'num' || t.k === 'id' || t.k === 'i' || t.k === 'ans' || t.k === 'lp' || t.k === 'fn' || t.k === 'ran' || t.k === 'reg');

class P {
  constructor(toks) { this.t = toks; this.p = 0; this.fracUsed = false; }
  peek(o = 0) { return this.t[this.p + o]; }
  next() { return this.t[this.p++]; }
  parseFull() { const n = this.parseCmp(); if (this.p < this.t.length) throw SynErr(); return n; }
  parseCmp() {
    let l = this.parseAdd();
    while (this.peek() && this.peek().k === 'cmp') {
      const op = this.next().v;
      const r = this.parseAdd();
      l = { n: 'cmp', op, l, r };
    }
    return l;
  }
  parseAdd() {
    let l = this.parseMul();
    while (this.peek() && this.peek().k === 'op' && (this.peek().v === '+' || this.peek().v === '-')) {
      const op = this.next().v;
      const r = this.parseMul();
      l = { n: 'bin', op, l, r };
    }
    return l;
  }
  parseMul() {
    let l = this.parseNC();
    for (;;) {
      const t = this.peek();
      if (t && t.k === 'op' && (t.v === '*' || t.v === '/')) {
        const op = this.next().v;
        const r = this.parseNC();
        l = { n: 'bin', op, l, r };
      } else break;
    }
    return l;
  }
  // omitted multiplication (2A, 3Abs(M, A(B+C)) binds tighter than ÷, ×, nPr and nCr, as on the calculator: 1÷2A = 1÷(2A)
  parseImp() {
    let l = this.parseUnary();
    while (startsAtom(this.peek())) {
      const r = this.parseUnary();
      l = { n: 'bin', op: '*', l, r };
    }
    return l;
  }
  parseNC() {
    let l = this.parseImp();
    while (this.peek() && (this.peek().k === 'npr' || this.peek().k === 'ncr')) {
      const k = this.next().k;
      const r = this.parseImp();
      l = { n: k, l, r };
    }
    return l;
  }
  parseUnary() {
    const t = this.peek();
    if (t && t.k === 'op' && t.v === '-') { this.next(); return { n: 'neg', a: this.parseUnary() }; }
    if (t && t.k === 'op' && t.v === '+') { this.next(); return this.parseUnary(); }
    return this.parsePow();
  }
  parsePow() {
    const base = this.parsePost();
    const t = this.peek();
    if (t && t.k === 'op' && t.v === '^') { this.next(); const e = this.parseUnary(); return { n: 'pow', l: base, r: e }; }
    if (t && t.k === 'xrt') { this.next(); const e = this.parseUnary(); return { n: 'xrt', l: base, r: e }; }
    return base;
  }
  parsePost() {
    let a = this.parseAtom();
    for (;;) {
      const t = this.peek();
      if (!t) break;
      if (t.k === 'sq') { this.next(); a = { n: 'sq', a }; }
      else if (t.k === 'cube') { this.next(); a = { n: 'cube', a }; }
      else if (t.k === 'bang') { this.next(); a = { n: 'fact', a }; }
      else if (t.k === 'inv') { this.next(); a = { n: 'inv', a }; }
      else if (t.k === 'pct') { this.next(); a = { n: 'pct', a }; }
      else if (t.k === 'ee') {
        this.next();
        let sg = 1;
        if (this.peek() && this.peek().k === 'op' && (this.peek().v === '-' || this.peek().v === '+')) { if (this.next().v === '-') sg = -1; }
        const nt = this.next();
        if (!nt || nt.k !== 'num') throw SynErr();
        a = { n: 'ee', a, e: sg * nt.v };
      } else if (t.k === 'frac') {
        if (a.n !== 'num') throw SynErr();
        this.next();
        const b = this.next();
        if (!b || b.k !== 'num') throw SynErr();
        let node = { n: 'frac', w: 0, p: a.v, q: b.v };
        if (this.peek() && this.peek().k === 'frac') {
          this.next();
          const c = this.next();
          if (!c || c.k !== 'num') throw SynErr();
          node = { n: 'frac', w: a.v, p: b.v, q: c.v };
        }
        this.fracUsed = true;
        a = node;
      } else if (t.k === 'drg') {
        this.next();
        a = { n: 'drg', a, u: t.u };
      } else if (t.k === 'dms') {
        this.next();
        const parts = [a];
        while (this.peek() && this.peek().k === 'num' && this.peek(1) && this.peek(1).k === 'dms') {
          parts.push({ n: 'num', v: this.next().v });
          this.next();
        }
        a = { n: 'dms', parts };
      } else break;
    }
    return a;
  }
  parseAtom() {
    const t = this.next();
    if (!t) throw SynErr();
    if (t.k === 'num') return { n: 'num', v: t.v };
    if (t.k === 'i') return { n: 'i' };
    if (t.k === 'ans') return { n: 'ans' };
    if (t.k === 'ran') return { n: 'ran' };
    if (t.k === 'reg') return { n: 'reg', v: t.v };
    if (t.k === 'id') return { n: 'var', v: t.v };
    if (t.k === 'fn') {
      if (this.peek() && this.peek().k === 'lp') this.next();
      const a = this.parseCmp();
      let b = null;
      if (this.peek() && this.peek().k === 'comma') { this.next(); b = this.parseCmp(); }
      if (this.peek() && this.peek().k === 'rp') this.next();
      if (b) return { n: 'fn2', f: t.v, a, b };
      return { n: 'fn', f: t.v, a };
    }
    if (t.k === 'lp') {
      const e = this.parseCmp();
      if (this.peek() && this.peek().k === 'rp') this.next();
      return e;
    }
    throw SynErr();
  }
}
function parseExpr(toks) { return new P(toks).parseFull(); }
function parseExprF(toks) { const pp = new P(toks); const ast = pp.parseFull(); return { ast, frac: pp.fracUsed }; }
function parseDTexprs(toks) {
  const pp = new P(toks);
  const x = pp.parseCmp();
  let y = null, f = null;
  if (pp.peek() && pp.peek().k === 'comma') { pp.next(); y = pp.parseCmp(); }
  if (pp.peek() && pp.peek().k === 'semi') { pp.next(); f = pp.parseCmp(); }
  if (pp.p < pp.t.length) throw SynErr();
  return { x, y, f };
}

// ---------- evaluator ----------
function fact(n) {
  if (!Number.isInteger(n) || n < 0 || n > 69) throw MathErr();
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}
function ev(node, env) {
  switch (node.n) {
    case 'num': return C(node.v);
    case 'i': if (env.mode !== 'CMPLX') throw SynErr(); return C(0, 1);
    case 'ans': return env.Ans();
    case 'ran': return C(Math.floor(Math.random() * 1000) / 1000);
    case 'var': return env.vars[node.v] || C(0);
    case 'reg': {
      const st = env.stat;
      if (!st) throw SynErr();
      const L = st.list;
      const v = node.v;
      const nn = L.reduce((a, d) => a + d.f, 0);
      if (v === 'n') return C(nn);
      if (!L.length) {
        if (v[0] === 'm') throw MathErr();
        return C(0);
      }
      if (v === 'maxX') return C(Math.max.apply(null, L.map((d) => d.x)));
      if (v === 'minX') return C(Math.min.apply(null, L.map((d) => d.x)));
      if (v === 'maxY') return C(Math.max.apply(null, L.map((d) => (d.y == null ? 0 : d.y))));
      if (v === 'minY') return C(Math.min.apply(null, L.map((d) => (d.y == null ? 0 : d.y))));
      let s = 0;
      for (const d of L) {
        const y = d.y == null ? 0 : d.y;
        if (v === 'Σx') s += d.f * d.x;
        else if (v === 'Σy') s += d.f * y;
        else if (v === 'Σx²') s += d.f * d.x * d.x;
        else if (v === 'Σy²') s += d.f * y * y;
        else if (v === 'Σxy') s += d.f * d.x * y;
      }
      return chk(C(s));
    }
    case 'neg': return cneg(ev(node.a, env));
    case 'sq': { const a = ev(node.a, env); return chk(cmul(a, a)); }
    case 'cube': { const a = ev(node.a, env); return chk(cmul(cmul(a, a), a)); }
    case 'inv': return chk(cdiv(C(1), ev(node.a, env)));
    case 'pct': return chk(cdiv(ev(node.a, env), C(100)));
    case 'fact': return C(fact(realOnly(ev(node.a, env))));
    case 'ee': { const a = ev(node.a, env); return chk(cmul(a, C(Math.pow(10, node.e)))); }
    case 'frac': {
      if (node.q === 0) throw MathErr();
      return C(node.w + node.p / node.q);
    }
    case 'drg': {
      const z = ev(node.a, env);
      const f = angFac(node.u) / angFac(env.ang || 'D');
      return C(z.re * f, z.im * f);
    }
    case 'dms': {
      const vals = node.parts.map((pn) => realOnly(ev(pn, env)));
      let v = 0;
      const div = [1, 60, 3600];
      vals.forEach((x, idx) => { v += x / (div[idx] || 3600); });
      return C(v);
    }
    case 'pow': return chk(cpow(ev(node.l, env), ev(node.r, env)));
    case 'xrt': {
      const a = realOnly(ev(node.l, env));
      const b = realOnly(ev(node.r, env));
      if (a === 0) throw MathErr();
      if (b < 0) {
        if (Number.isInteger(a) && Math.abs(a) % 2 === 1) return C(-Math.pow(-b, 1 / a));
        throw MathErr();
      }
      return chk(C(Math.pow(b, 1 / a)));
    }
    case 'npr': case 'ncr': {
      const n = realOnly(ev(node.l, env));
      const r = realOnly(ev(node.r, env));
      if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) throw MathErr();
      let v = 1;
      for (let k = 0; k < r; k++) v = v * (n - k) / (node.n === 'ncr' ? k + 1 : 1);
      return chk(C(v));
    }
    case 'bin': {
      const a = ev(node.l, env), b = ev(node.r, env);
      if (node.op === '+') return chk(cadd(a, b));
      if (node.op === '-') return chk(csub(a, b));
      if (node.op === '*') return chk(cmul(a, b));
      return chk(cdiv(a, b));
    }
    case 'cmp': {
      const a = ev(node.l, env), b = ev(node.r, env);
      if (a.im !== 0 || b.im !== 0) throw MathErr();
      const x = a.re, y = b.re;
      let r;
      if (node.op === '=') r = x === y;
      else if (node.op === '≠') r = x !== y;
      else if (node.op === '>') r = x > y;
      else if (node.op === '<') r = x < y;
      else if (node.op === '≥') r = x >= y;
      else r = x <= y;
      return C(r ? 1 : 0);
    }
    case 'fn2': {
      const f = node.f;
      if (f === 'log') {
        const b = realOnly(ev(node.a, env));
        const x = realOnly(ev(node.b, env));
        if (b <= 0 || b === 1 || x <= 0) throw MathErr();
        return chk(C(Math.log(x) / Math.log(b)));
      }
      if (f === 'Pol') {
        const x = realOnly(ev(node.a, env));
        const y = realOnly(ev(node.b, env));
        if (x === 0 && y === 0) throw MathErr();
        const r = Math.hypot(x, y);
        const th = Math.atan2(y, x) / angFac(env.ang);
        env.vars.X = C(r); env.vars.Y = C(th);
        return C(r);
      }
      if (f === 'Rec') {
        const r = realOnly(ev(node.a, env));
        const th = realOnly(ev(node.b, env)) * angFac(env.ang);
        const x = r * Math.cos(th), y = r * Math.sin(th);
        env.vars.X = C(x); env.vars.Y = C(y);
        return chk(C(x));
      }
      throw SynErr();
    }
    case 'fn': {
      const f = node.f;
      const a = ev(node.a, env);
      if (f === 'Abs') return C(Math.hypot(a.re, a.im));
      if (f === 'Conjg') { if (env.mode !== 'CMPLX') throw SynErr(); return C(a.re, -a.im); }
      if (f === 'arg') {
        if (env.mode !== 'CMPLX') throw SynErr();
        if (a.re === 0 && a.im === 0) throw MathErr();
        return C(Math.atan2(a.im, a.re) / angFac(env.ang));
      }
      if (f === 'sqrt' && env.mode === 'CMPLX' && (a.im !== 0 || a.re < 0)) {
        const r = Math.hypot(a.re, a.im), re = Math.sqrt((r + a.re) / 2), im = Math.sqrt(Math.max(0, (r - a.re) / 2));
        return C(re, a.im < 0 ? -im : im);
      }
      const x = realOnly(a);
      if (f === 'sqrt') { if (x < 0) throw MathErr(); return C(Math.sqrt(x)); }
      if (f === 'cbrt') return C(Math.cbrt(x));
      if (f === 'ln') { if (x <= 0) throw MathErr(); return C(Math.log(x)); }
      if (f === 'log') { if (x <= 0) throw MathErr(); return C(Math.log10(x)); }
      if (f === 'sinh') return chk(C(Math.sinh(x)));
      if (f === 'cosh') return chk(C(Math.cosh(x)));
      if (f === 'tanh') return C(Math.tanh(x));
      if (f === 'sinh⁻¹') return chk(C(Math.asinh(x)));
      if (f === 'cosh⁻¹') { if (x < 1) throw MathErr(); return chk(C(Math.acosh(x))); }
      if (f === 'tanh⁻¹') { if (Math.abs(x) >= 1) throw MathErr(); return chk(C(Math.atanh(x))); }
      const fac = angFac(env.ang);
      if (f === 'sin⁻¹') { if (Math.abs(x) > 1) throw MathErr(); return C(Math.asin(x) / fac); }
      if (f === 'cos⁻¹') { if (Math.abs(x) > 1) throw MathErr(); return C(Math.acos(x) / fac); }
      if (f === 'tan⁻¹') return C(Math.atan(x) / fac);
      const r = x * fac;
      if (f === 'sin') return chk(C(Math.sin(r)));
      if (f === 'cos') return chk(C(Math.cos(r)));
      if (f === 'tan') { const c = Math.cos(r); if (Math.abs(c) < 1e-12) throw MathErr(); return chk(C(Math.tan(r))); }
      if (f === 'Rnd') return C(rndTo(x));
      throw SynErr();
    }
    default: throw SynErr();
  }
}
function rndTo(x) {
  const d = DISPSET;
  if (d.kind === 'Fix') { const m = Math.pow(10, d.n); return Math.round(x * m) / m; }
  if (d.kind === 'Sci') return Number(x.toPrecision(d.n));
  return Number(x.toPrecision(10));
}

// ---------- compiler ----------
function splitStatements(toks) {
  const out = [];
  let cur = [];
  for (const t of toks) {
    if (t.k === 'sep') { if (cur.length) out.push({ toks: cur, pause: false }); cur = []; }
    else if (t.k === 'disp') { if (cur.length) out.push({ toks: cur, pause: true }); cur = []; }
    else cur.push(t);
  }
  if (cur.length) out.push({ toks: cur, pause: false });
  return out;
}

function isMpTail(toks, n) {
  return n >= 3 && toks[n - 2].k === 'id' && toks[n - 2].v === 'M' && toks[n - 1].k === 'op' && (toks[n - 1].v === '+' || toks[n - 1].v === '-');
}
function clsSimple(toks, pause) {
  if (toks.length === 2 && toks[0].k === 'id' && toks[0].v === 'M' && toks[1].k === 'op' && (toks[1].v === '+' || toks[1].v === '-')) {
    return { t: 'mp', sign: toks[1].v === '+' ? 1 : -1, pause };
  }
  // {expr} M+ / {expr} M-  (M+ / M- key at the end of a statement; the expression value goes to Ans, then M +/-= value)
  if (isMpTail(toks, toks.length)) {
    const sg = toks[toks.length - 1].v === '+' ? 1 : -1;
    return { t: 'mp', sign: sg, e: parseExpr(toks.slice(0, -2)), pause };
  }
  if (toks[0].k === 'kw' && toks[0].v === 'Goto') {
    if (toks.length !== 2 || toks[1].k !== 'num') throw SynErr();
    return { t: 'goto', num: toks[1].raw, pause };
  }
  const stoIdx = toks.findIndex((t) => t.k === 'sto');
  if (stoIdx >= 0) {
    if (stoIdx !== toks.length - 2 || toks[toks.length - 1].k !== 'id') throw SynErr();
    return { t: 'sto', e: parseExpr(toks.slice(0, stoIdx)), v: toks[toks.length - 1].v, pause };
  }
  return { t: 'ex', e: parseExpr(toks), pause };
}

function classify(toks, pause) {
  const t0 = toks[0];
  if (toks[toks.length - 1].k === 'dtk') {
    const parts = parseDTexprs(toks.slice(0, -1));
    return { t: 'dt', x: parts.x, y: parts.y, f: parts.f, pause };
  }
  if (t0.k === 'kw' && (t0.v === 'FreqOn' || t0.v === 'FreqOff')) {
    if (toks.length !== 1) throw SynErr();
    return { t: 'freq', on: t0.v === 'FreqOn', pause };
  }
  if (t0.k === 'q') {
    if (toks.length !== 3 || toks[1].k !== 'sto' || toks[2].k !== 'id') throw SynErr();
    return { t: 'in', v: toks[2].v, pause };
  }
  const impIdx = [];
  toks.forEach((t, idx) => { if (t.k === 'imp') impIdx.push(idx); });
  if (impIdx.length) {
    const segs = [];
    let prev = 0;
    for (const idx of impIdx) { segs.push(toks.slice(prev, idx)); prev = idx + 1; }
    segs.push(toks.slice(prev));
    const conds = segs.slice(0, -1).map((sg) => { if (!sg.length) throw SynErr(); return parseExpr(sg); });
    const actT = segs[segs.length - 1];
    let act = null;
    if (actT.length) {
      if (actT[0].k === 'q') throw MathErr();
      if (actT[0].k === 'kw' && actT[0].v === 'Break') {
        if (actT.length !== 1) throw SynErr();
        act = { t: 'break', pause };
      } else if (actT[0].k === 'kw' && STRUCT.has(actT[0].v) && actT[0].v !== 'Goto') throw SynErr();
      else act = clsSimple(actT, pause);
    }
    return { t: 'cond', cs: conds, act, pause: false };
  }
  if (t0.k === 'kw' && (t0.v === 'Norm' || t0.v === 'Fix' || t0.v === 'Sci')) {
    if (toks.length !== 2 || toks[1].k !== 'num' || !/^\d$/.test(toks[1].raw)) throw SynErr();
    let n = +toks[1].raw;
    if (t0.v === 'Norm' && n !== 1 && n !== 2) throw SynErr();
    if (t0.v === 'Sci' && n === 0) n = 10;
    return { t: 'dset', kind: t0.v, n, pause };
  }
  if (t0.k === 'kw') {
    const kw = t0.v;
    if (kw === 'Lbl') { if (toks.length !== 2 || toks[1].k !== 'num') throw SynErr(); return { t: 'lbl', num: toks[1].raw, pause }; }
    if (kw === 'Goto') return clsSimple(toks, pause);
    if (kw === 'While') { if (toks.length < 2) throw SynErr(); return { t: 'while', e: parseExpr(toks.slice(1)), pause }; }
    if (kw === 'WhileEnd') { if (toks.length !== 1) throw SynErr(); return { t: 'wend', pause }; }
    if (kw === 'If') { if (toks.length < 2) throw SynErr(); return { t: 'if', e: parseExpr(toks.slice(1)), pause }; }
    if (kw === 'Then') { if (toks.length !== 1) throw SynErr(); return { t: 'then', pause }; }
    if (kw === 'Else') { if (toks.length !== 1) throw SynErr(); return { t: 'else', pause }; }
    if (kw === 'IfEnd') { if (toks.length !== 1) throw SynErr(); return { t: 'ifend', pause }; }
    if (kw === 'Break') { if (toks.length !== 1) throw SynErr(); return { t: 'break', pause }; }
    if (kw === 'Next') { if (toks.length !== 1) throw SynErr(); return { t: 'next', pause }; }
    if (kw === 'For') {
      const stoIdx = toks.findIndex((t) => t.k === 'sto');
      if (stoIdx < 0 || toks[stoIdx + 1] == null || toks[stoIdx + 1].k !== 'id') throw SynErr();
      const toIdx = toks.findIndex((t) => t.k === 'kw' && t.v === 'To');
      if (toIdx < 0 || toIdx !== stoIdx + 2) throw SynErr();
      const stepIdx = toks.findIndex((t) => t.k === 'kw' && t.v === 'Step');
      const endToks = stepIdx >= 0 ? toks.slice(toIdx + 1, stepIdx) : toks.slice(toIdx + 1);
      if (!endToks.length) throw SynErr();
      const stepToks = stepIdx >= 0 ? toks.slice(stepIdx + 1) : null;
      if (stepIdx >= 0 && !stepToks.length) throw SynErr();
      return { t: 'for', startE: parseExpr(toks.slice(1, stoIdx)), v: toks[stoIdx + 1].v, endE: parseExpr(endToks), stepE: stepToks ? parseExpr(stepToks) : null, pause };
    }
    throw SynErr();
  }
  return clsSimple(toks, pause);
}

function compileProgram(text) {
  const toks = tokenize(text);
  const raw0 = splitStatements(toks);
  const raw = [];
  for (const r of raw0) {
    const t0 = r.toks[0];
    if (t0.k === 'kw' && (t0.v === 'Then' || t0.v === 'Else') && r.toks.length > 1) {
      raw.push({ toks: [t0], pause: false });
      raw.push({ toks: r.toks.slice(1), pause: r.pause });
    } else raw.push(r);
  }
  const stmts = raw.map((r) => classify(r.toks, r.pause));
  const lbl = {};
  const wStack = [], iStack = [], fStack = [];
  stmts.forEach((s, pc) => {
    if (s.t === 'lbl' && lbl[s.num] == null) lbl[s.num] = pc;
    if (s.t === 'while') wStack.push(pc);
    if (s.t === 'wend') { if (!wStack.length) throw SynErr(); const st = wStack.pop(); stmts[st].endPc = pc; s.startPc = st; }
    if (s.t === 'if') iStack.push(pc);
    if (s.t === 'else') { if (!iStack.length) throw SynErr(); stmts[iStack[iStack.length - 1]].elsePc = pc; }
    if (s.t === 'ifend') {
      if (!iStack.length) throw SynErr();
      const st = iStack.pop();
      stmts[st].endPc = pc;
      if (stmts[st].elsePc != null) stmts[stmts[st].elsePc].endPc = pc;
    }
    if (s.t === 'for') fStack.push(pc);
    if (s.t === 'next') { if (!fStack.length) throw SynErr(); const st = fStack.pop(); stmts[st].nextPc = pc; s.forPc = st; }
  });
  if (wStack.length || iStack.length || fStack.length) throw SynErr();
  const resolveBreak = (pc, s) => {
    let depth = 0;
    let tgt = -1;
    for (let j = pc + 1; j < stmts.length; j++) {
      const k = stmts[j].t;
      if (k === 'while' || k === 'for') depth++;
      else if (k === 'wend' || k === 'next') {
        if (depth === 0) { tgt = j + 1; break; }
        depth--;
      }
    }
    if (tgt < 0) throw SynErr();
    s.target = tgt;
  };
  stmts.forEach((s, pc) => {
    if (s.t === 'cond' && s.act && s.act.t === 'break') resolveBreak(pc, s.act);
    if (s.t === 'break') resolveBreak(pc, s);
  });
  return { stmts, lbl };
}


// ---------- clean up pasted program text ----------
function importSiteText(raw) {
  let s = String(raw)
    .replace(/┘/g, '÷')
    .replace(/[，]/g, ',')
    .replace(/[；]/g, ';')
    .replace(/[：]/g, ':')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')');
  s = s.replace(/(Ans)2(?![\d.])/g, '$1²');
  s = s.replace(/(Ans)3(?![\d.])/g, '$1³');
  s = s.replace(/([ABCDXYM)])2(?![\d.])/g, '$1²');
  s = s.replace(/([ABCDXYM)])3(?![\d.])/g, '$1³');
  s = s.replace(/(Σx)2(?![\d.])/g, '$1²');
  s = s.replace(/(Σy)2(?![\d.])/g, '$1²');
  return s;
}
// ---------- step count ----------
function stepCount(text) {
  try {
    let t = String(text).replace(/\r/g, '').replace(/[ \t]*\n[ \t]*/g, (m, off, all) => {
      const prev = all.slice(0, off).trimEnd().slice(-1);
      return prev === ':' || prev === '◢' || prev === '' ? '' : ':';
    }).replace(/[:\s]+$/, '');
    const toks = tokenize(importSiteText(t));
    let b = 0;
    toks.forEach((k, i) => {
      if (k.k === 'op' && i > 0 && (k.v === '+' || k.v === '-') && toks[i - 1].k === 'id' && toks[i - 1].v === 'M' && (i + 1 >= toks.length || toks[i + 1].k === 'sep' || toks[i + 1].k === 'disp')) b += 0; // M+ / M- = 1 step (the M counted already)
      else if (k.k === 'num') b += k.raw === 'pi' ? 1 : k.raw.length;
      else if (k.k === 'lp' && i > 0 && (toks[i - 1].k === 'fn' || (toks[i - 1].k === 'kw' && toks[i - 1].v === 'cbrt'))) b += 0;
      else b += 1;
    });
    return b;
  } catch (e) { return null; }
}

// ---------- runner ----------
class Runner {
  constructor(prog, mode, vars, ang) {
    this.s = prog.stmts;
    this.lbl = prog.lbl;
    this.mode = mode;
    this.vars = vars;
    this.ang = ang || 'D';
    this.pc = 0;
    this.ans = C(0);
    this.forRT = {};
    this.waitVar = null;
    this.done = false;
    this.stat = mode === 'SD' || mode === 'REG' ? { freq: false, list: [] } : null;
  }
  env() {
    const self = this;
    return { vars: this.vars, mode: this.mode === 'SD' || this.mode === 'REG' ? 'COMP' : this.mode, ang: this.ang, Ans: () => self.ans, stat: this.stat };
  }
  truth(z) { if (z.im !== 0) throw MathErr(); return z.re !== 0; }
  doSimple(st) {
    if (st.t === 'break') { this.pc = st.target; return null; }
    if (st.t === 'goto') {
      const tgt = this.lbl[st.num];
      if (tgt == null) throw GoErr();
      this.pc = tgt;
      return null;
    }
    if (st.t === 'mp') {
      let val = this.ans;
      if (st.e) {
        if (this.mode === 'SD' || this.mode === 'REG') throw SynErr(); // M+ key is DT in SD/REG
        val = chk(ev(st.e, this.env()));
      }
      const m = this.vars.M || C(0);
      this.vars.M = chk(st.sign > 0 ? cadd(m, val) : csub(m, val));
      this.ans = val;
      this.pc++;
      return st.pause ? { ev: 'disp', val } : null;
    }
    if (st.t === 'sto') {
      const val = chk(ev(st.e, this.env()));
      this.vars[st.v] = val;
      this.ans = val;
      this.pc++;
      return st.pause ? { ev: 'disp', val } : null;
    }
    if (st.t === 'ex') {
      const val = chk(ev(st.e, this.env()));
      this.ans = val;
      this.pc++;
      return st.pause ? { ev: 'disp', val } : null;
    }
    throw SynErr();
  }
  step() {
    if (this.pc >= this.s.length) { this.done = true; return { ev: 'done', val: this.ans }; }
    const st = this.s[this.pc];
    try {
      switch (st.t) {
        case 'in':
          this.waitVar = st.v;
          return { ev: 'input', v: st.v };
        case 'lbl':
        case 'then':
        case 'ifend':
          this.pc++;
          return null;
        case 'dset':
          setDisp(st.kind, st.n);
          this.pc++;
          return null;
        case 'freq':
          if (!this.stat) throw SynErr();
          this.stat.freq = st.on;
          this.pc++;
          return null;
        case 'dt': {
          if (!this.stat) throw SynErr();
          const e = this.env();
          const xv = ev(st.x, e);
          if (xv.im !== 0) throw MathErr();
          let yv = null;
          if (st.y) { const t = ev(st.y, e); if (t.im !== 0) throw MathErr(); yv = t.re; }
          let fv = 1;
          if (st.f) { const t = ev(st.f, e); if (t.im !== 0 || t.re <= 0) throw MathErr(); fv = t.re; }
          this.stat.list.push({ x: xv.re, y: yv, f: fv });
          this.ans = C(this.stat.list.reduce((a, d) => a + d.f, 0));
          this.pc++;
          return st.pause ? { ev: 'disp', val: this.ans } : null;
        }
        case 'goto':
        case 'mp':
        case 'sto':
        case 'ex':
        case 'break':
          return this.doSimple(st);
        case 'cond': {
          for (const c of st.cs) {
            const cv = ev(c, this.env());
            this.ans = cv; // fx-50FH II: the condition before ⇒ is a calculation; its value (comparison: 1 or 0) goes into Ans
            if (!this.truth(cv)) { this.pc++; return null; }
          }
          if (!st.act) { this.pc++; return null; }
          const saved = this.pc;
          const r = this.doSimple(st.act);
          if (st.act.t !== 'goto' && st.act.t !== 'break') this.pc = saved + 1;
          return r;
        }
        case 'while': {
          if (this.truth(ev(st.e, this.env()))) this.pc++;
          else this.pc = st.endPc + 1;
          return null;
        }
        case 'wend':
          this.pc = st.startPc;
          return null;
        case 'if': {
          if (this.truth(ev(st.e, this.env()))) this.pc++;
          else this.pc = (st.elsePc != null ? st.elsePc : st.endPc) + 1;
          return null;
        }
        case 'else':
          this.pc = st.endPc + 1;
          return null;
        case 'for': {
          const sv = chk(ev(st.startE, this.env()));
          const en = chk(ev(st.endE, this.env()));
          const sp = st.stepE ? chk(ev(st.stepE, this.env())) : C(1);
          if (sv.im !== 0 || en.im !== 0 || sp.im !== 0) throw MathErr();
          if (sp.re === 0) throw MathErr();
          this.vars[st.v] = sv;
          this.ans = sv;
          this.forRT[this.pc] = { end: en.re, step: sp.re };
          const over = sp.re >= 0 ? sv.re > en.re : sv.re < en.re;
          this.pc = over ? st.nextPc + 1 : this.pc + 1;
          return null;
        }
        case 'next': {
          const rt = this.forRT[st.forPc];
          if (!rt) throw SynErr();
          const fst = this.s[st.forPc];
          const nv = (this.vars[fst.v] || C(0)).re + rt.step;
          this.vars[fst.v] = C(nv);
          const over = rt.step >= 0 ? nv > rt.end : nv < rt.end;
          this.pc = over ? this.pc + 1 : st.forPc + 1;
          return null;
        }
        default:
          throw SynErr();
      }
    } catch (e) {
      this.done = true;
      return { ev: 'err', msg: e.calc || 'Syntax ERROR' };
    }
  }
  provideInput(z) {
    if (this.waitVar == null) return;
    this.vars[this.waitVar] = z;
    this.waitVar = null;
    this.pc++;
  }
}

function runUntil(runner, maxSteps = 200000) {
  for (let g = 0; g < maxSteps; g++) {
    const r = runner.step();
    if (r) return r;
  }
  runner.done = true;
  return { ev: 'busy' };
}

// ---------- formatting ----------
function trimMinus(s) { return s.replace('-', '−'); }
function sciForm(v, sig) {
  const a = Math.abs(v);
  const e = Math.floor(Math.log10(a));
  let m = v / Math.pow(10, e);
  m = Number(m.toPrecision(sig));
  return trimMinus(String(m)) + '×10^' + e;
}
function fmtReal(x) {
  if (Object.is(x, -0)) x = 0;
  const d = DISPSET;
  if (d.kind === 'Fix') {
    if (Math.abs(x) >= 1e10) return sciForm(Number(x.toPrecision(10)), 10);
    let s = x.toFixed(d.n);
    if (parseFloat(s) === 0) s = (0).toFixed(d.n);
    return trimMinus(s);
  }
  if (d.kind === 'Sci') {
    if (x === 0) return (0).toFixed(Math.max(0, d.n - 1)) + '×10^0';
    return sciForm(x, d.n);
  }
  let v = Number(x.toPrecision(10));
  if (v === 0) return '0';
  const a = Math.abs(v);
  const small = d.kind === 'Norm' && d.n === 2 ? 1e-9 : 1e-2;
  if (a >= 1e10 || a < small) return sciForm(v, 10);
  let s = String(v);
  if (s.includes('e')) s = v.toFixed(12);
  return trimMinus(s);
}
function fmtC(z) {
  if (!z) return '';
  if (z.im === 0) return fmtReal(z.re);
  const im = fmtReal(Math.abs(z.im)) === '1' ? '' : fmtReal(Math.abs(z.im));
  const sign = z.im < 0 ? '−' : '+';
  if (z.re === 0) return (z.im < 0 ? '−' : '') + im + 'i';
  return fmtReal(z.re) + ' ' + sign + ' ' + im + 'i';
}

// ---------- fraction display ----------
function toFrac(v) {
  if (!isFinite(v) || v === 0) return null;
  const sign = v < 0 ? -1 : 1;
  let x = Math.abs(v);
  if (x > 1e9) return null;
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
  for (let it = 0; it < 40; it++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0, k2 = a * k1 + k0;
    if (k2 > 99999) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(h1 / k1 - x) < 5e-10 * Math.max(1, x)) break;
    const fr = b - a;
    if (fr < 1e-12) break;
    b = 1 / fr;
  }
  if (k1 < 1) return null;
  if (Math.abs(h1 / k1 - x) > 1e-9 * Math.max(1, x)) return null;
  if (k1 === 1) return null;
  if (String(h1).length + String(k1).length > 9) return null;
  return { p: sign * h1, q: k1 };
}
function fmtFrac(v, improper) {
  const f = toFrac(v);
  if (!f) return null;
  const s = f.p < 0 ? '−' : '';
  const P = Math.abs(f.p);
  if (improper || P < f.q) return s + P + '⌟' + f.q;
  const w = Math.floor(P / f.q);
  const r = P - w * f.q;
  return s + w + '⌟' + r + '⌟' + f.q;
}
function fmtDMS(v) {
  const s = v < 0 ? '−' : '';
  let x = Math.abs(v);
  let dg = Math.floor(x);
  let rem = (x - dg) * 60;
  let mn = Math.floor(rem);
  let sc = (rem - mn) * 60;
  sc = Math.round(sc * 100) / 100;
  if (sc >= 60) { sc -= 60; mn += 1; }
  if (mn >= 60) { mn -= 60; dg += 1; }
  return s + dg + '°' + mn + '°' + (Number.isInteger(sc) ? sc : sc.toFixed(2)) + '°';
}

// ---------- scientific constants (fx-50FH set, CODATA 1998 as used by that generation) ----------
const CONSTS = [
  ['01', 'mp', 1.67262158e-27], ['02', 'mn', 1.67492716e-27], ['03', 'me', 9.10938188e-31], ['04', 'mμ', 1.88353109e-28],
  ['05', 'a0', 5.291772083e-11], ['06', 'h', 6.62606876e-34], ['07', 'μN', 5.05078317e-27], ['08', 'μB', 9.27400899e-24],
  ['09', 'ħ', 1.054571596e-34], ['10', 'α', 7.297352533e-3], ['11', 're', 2.817940285e-15], ['12', 'λc', 2.426310215e-12],
  ['13', 'γp', 2.6752212e8], ['14', 'λcp', 1.321409847e-15], ['15', 'λcn', 1.319590898e-15], ['16', 'R∞', 1.0973731568549e7],
  ['17', 'u', 1.66053873e-27], ['18', 'μp', 1.410606633e-26], ['19', 'μe', -9.28476362e-24], ['20', 'μn', -9.6623640e-27],
  ['21', 'μμ', -4.49044813e-26], ['22', 'F', 96485.3415], ['23', 'e⁻', 1.602176462e-19], ['24', 'NA', 6.02214199e23],
  ['25', 'k', 1.3806503e-23], ['26', 'Vm', 0.022413996], ['27', 'R', 8.314472], ['28', 'C0', 299792458],
  ['29', 'C1', 3.74177107e-16], ['30', 'C2', 0.014387752], ['31', 'ε0', 8.854187817e-12], ['32', 'μ0', 1.2566370614e-6],
  ['33', 'φ0', 2.067833636e-15], ['34', 'g', 9.80665], ['35', 'G0', 7.748091696e-5], ['36', 'Z0', 376.730313461],
  ['37', 't', 273.15], ['38', 'G', 6.673e-11], ['39', 'atm', 101325], ['40', 'RK', 25812.807572],
];

window.FX = { C, MathErr, SynErr, chk, tokenize, parseExpr, parseExprF, parseDTexprs, ev, compileProgram, Runner, runUntil, importSiteText, stepCount, fmtReal, fmtC, toFrac, fmtFrac, fmtDMS, setDisp, getDisp, CONSTS, angFac };
})();

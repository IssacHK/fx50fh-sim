import { useState, useRef } from "react";

// fx-50FH engine v3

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
  'WhileEnd', 'FreqOff', 'FreqOn', 'sinh\u207B\u00B9', 'cosh\u207B\u00B9', 'tanh\u207B\u00B9',
  'sin\u207B\u00B9', 'cos\u207B\u00B9', 'tan\u207B\u00B9',
  '\u03A3x\u00B2', '\u03A3y\u00B2', '\u03A3xy', '\u03A3x', '\u03A3y', 'maxX', 'maxY', 'minX', 'minY',
  'While', 'IfEnd', 'Conjg', 'Break', 'Ran#',
  'sinh', 'cosh', 'tanh', 'sqrt', 'cbrt', 'Goto', 'Step', 'Next', 'Then', 'Else',
  'Abs', 'arg', 'nPr', 'nCr', 'Pol', 'Rec', 'Rnd', 'Lbl', 'For', 'Ans', 'sin', 'cos', 'tan', 'log', 'xrt',
  'If', 'To', 'ln', 'DT', 'n',
];
const REGSET = new Set(['\u03A3x\u00B2', '\u03A3y\u00B2', '\u03A3xy', '\u03A3x', '\u03A3y', 'maxX', 'maxY', 'minX', 'minY', 'n']);
const FNS = new Set(['Conjg', 'Abs', 'arg', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'sin\u207B\u00B9', 'cos\u207B\u00B9', 'tan\u207B\u00B9', 'sinh', 'cosh', 'tanh', 'sinh\u207B\u00B9', 'cosh\u207B\u00B9', 'tanh\u207B\u00B9', 'ln', 'log', 'Pol', 'Rec', 'Rnd']);
const STRUCT = new Set(['WhileEnd', 'While', 'IfEnd', 'If', 'Then', 'Else', 'Break', 'Goto', 'Lbl', 'For', 'To', 'Step', 'Next']);

function tokenize(src) {
  let s = String(src)
    .replace(/\u00B3\u221A/g, 'cbrt')      // ³√
    .replace(/[\u02E3x]\u221A/g, 'xrt')     // ˣ√ or x√
    .replace(/\u221A/g, 'sqrt')
    .replace(/[\u2212\u2010\u2013\u2014\uFF0D]/g, '-')
    .replace(/[\u00D7]/g, '*')
    .replace(/[\u00F7]/g, '/')
    .replace(/->/g, '\u2192')
    .replace(/=>/g, '\u21D2')
    .replace(/!=/g, '\u2260')
    .replace(/>=/g, '\u2265')
    .replace(/<=/g, '\u2264');
  const toks = [];
  let p = 0;
  while (p < s.length) {
    const ch = s[p];
    if (ch === ' ' || ch === '\t' || ch === '\r') { p++; continue; }
    if (ch === '\n' || ch === ':') { toks.push({ k: 'sep' }); p++; continue; }
    if (ch === '\u25E2') { toks.push({ k: 'disp' }); p++; continue; }
    if (ch === '?') { toks.push({ k: 'q' }); p++; continue; }
    if (ch === '\u2192') { toks.push({ k: 'sto' }); p++; continue; }
    if (ch === '\u21D2') { toks.push({ k: 'imp' }); p++; continue; }
    if (s.startsWith('\u207B\u00B9', p)) { toks.push({ k: 'inv' }); p += 2; continue; } // ⁻¹
    if (ch === '\u00B2') { toks.push({ k: 'sq' }); p++; continue; }
    if (ch === '\u00B3') { toks.push({ k: 'cube' }); p++; continue; }
    if (ch === '!') { toks.push({ k: 'bang' }); p++; continue; }
    if (ch === '%') { toks.push({ k: 'pct' }); p++; continue; }
    if (ch === '\u00B0') { toks.push({ k: 'dms' }); p++; continue; } // °
    if (ch === '\u231F') { toks.push({ k: 'frac' }); p++; continue; } // ⌟
    if (ch === ',') { toks.push({ k: 'comma' }); p++; continue; }
    if (ch === ';') { toks.push({ k: 'semi' }); p++; continue; }
    if ('+-*/^'.includes(ch)) { toks.push({ k: 'op', v: ch }); p++; continue; }
    if (ch === '(') { toks.push({ k: 'lp' }); p++; continue; }
    if (ch === ')') { toks.push({ k: 'rp' }); p++; continue; }
    if (ch === '=') { toks.push({ k: 'cmp', v: '=' }); p++; continue; }
    if (ch === '\u2260') { toks.push({ k: 'cmp', v: '\u2260' }); p++; continue; }
    if (ch === '>') { toks.push({ k: 'cmp', v: '>' }); p++; continue; }
    if (ch === '<') { toks.push({ k: 'cmp', v: '<' }); p++; continue; }
    if (ch === '\u2265') { toks.push({ k: 'cmp', v: '\u2265' }); p++; continue; }
    if (ch === '\u2264') { toks.push({ k: 'cmp', v: '\u2264' }); p++; continue; }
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
    if (ch === '\u1D07' || ch === 'E') { toks.push({ k: 'ee' }); p++; continue; }
    if (/[ABCDXYM]/.test(ch)) { toks.push({ k: 'id', v: ch }); p++; continue; }
    if (ch === 'i') { toks.push({ k: 'i' }); p++; continue; }
    if (ch === 'e') { toks.push({ k: 'num', v: Math.E, raw: 'e' }); p++; continue; }
    if (ch === '\u03C0') { toks.push({ k: 'num', v: Math.PI, raw: 'pi' }); p++; continue; }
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
      } else if (startsAtom(t)) {
        const r = this.parseNC();
        l = { n: 'bin', op: '*', l, r };
      } else break;
    }
    return l;
  }
  parseNC() {
    let l = this.parseUnary();
    while (this.peek() && (this.peek().k === 'npr' || this.peek().k === 'ncr')) {
      const k = this.next().k;
      const r = this.parseUnary();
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
        if (v === '\u03A3x') s += d.f * d.x;
        else if (v === '\u03A3y') s += d.f * y;
        else if (v === '\u03A3x\u00B2') s += d.f * d.x * d.x;
        else if (v === '\u03A3y\u00B2') s += d.f * y * y;
        else if (v === '\u03A3xy') s += d.f * d.x * y;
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
      else if (node.op === '\u2260') r = x !== y;
      else if (node.op === '>') r = x > y;
      else if (node.op === '<') r = x < y;
      else if (node.op === '\u2265') r = x >= y;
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
      const x = realOnly(a);
      if (f === 'sqrt') { if (x < 0) throw MathErr(); return C(Math.sqrt(x)); }
      if (f === 'cbrt') return C(Math.cbrt(x));
      if (f === 'ln') { if (x <= 0) throw MathErr(); return C(Math.log(x)); }
      if (f === 'log') { if (x <= 0) throw MathErr(); return C(Math.log10(x)); }
      if (f === 'sinh') return chk(C(Math.sinh(x)));
      if (f === 'cosh') return chk(C(Math.cosh(x)));
      if (f === 'tanh') return C(Math.tanh(x));
      if (f === 'sinh\u207B\u00B9') return chk(C(Math.asinh(x)));
      if (f === 'cosh\u207B\u00B9') { if (x < 1) throw MathErr(); return chk(C(Math.acosh(x))); }
      if (f === 'tanh\u207B\u00B9') { if (Math.abs(x) >= 1) throw MathErr(); return chk(C(Math.atanh(x))); }
      const fac = angFac(env.ang);
      if (f === 'sin\u207B\u00B9') { if (Math.abs(x) > 1) throw MathErr(); return C(Math.asin(x) / fac); }
      if (f === 'cos\u207B\u00B9') { if (Math.abs(x) > 1) throw MathErr(); return C(Math.acos(x) / fac); }
      if (f === 'tan\u207B\u00B9') return C(Math.atan(x) / fac);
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

function clsSimple(toks, pause) {
  if (toks.length === 2 && toks[0].k === 'id' && toks[0].v === 'M' && toks[1].k === 'op' && (toks[1].v === '+' || toks[1].v === '-')) {
    return { t: 'mp', sign: toks[1].v === '+' ? 1 : -1, pause };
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


// ---------- import from WebCal-style listings ----------
function importSiteText(raw) {
  let s = String(raw)
    .replace(/\u2518/g, '\u00F7')
    .replace(/[\uFF0C]/g, ',')
    .replace(/[\uFF1B]/g, ';')
    .replace(/[\uFF1A]/g, ':')
    .replace(/[\uFF08]/g, '(')
    .replace(/[\uFF09]/g, ')');
  s = s.replace(/(Ans)2(?![\d.])/g, '$1\u00B2');
  s = s.replace(/(Ans)3(?![\d.])/g, '$1\u00B3');
  s = s.replace(/([ABCDXYM)])2(?![\d.])/g, '$1\u00B2');
  s = s.replace(/([ABCDXYM)])3(?![\d.])/g, '$1\u00B3');
  s = s.replace(/(\u03A3x)2(?![\d.])/g, '$1\u00B2');
  s = s.replace(/(\u03A3y)2(?![\d.])/g, '$1\u00B2');
  return s;
}
// ---------- byte estimate ----------
function byteEstimate(text) {
  try {
    const toks = tokenize(text);
    let b = 0;
    for (const t of toks) b += t.k === 'num' ? t.raw.length : 1;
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
      const m = this.vars.M || C(0);
      this.vars.M = chk(st.sign > 0 ? cadd(m, this.ans) : csub(m, this.ans));
      this.pc++;
      return null;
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
            if (!this.truth(ev(c, this.env()))) { this.pc++; return null; }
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
function trimMinus(s) { return s.replace('-', '\u2212'); }
function sciForm(v, sig) {
  const a = Math.abs(v);
  const e = Math.floor(Math.log10(a));
  let m = v / Math.pow(10, e);
  m = Number(m.toPrecision(sig));
  return trimMinus(String(m)) + '\u00D710^' + e;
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
    if (x === 0) return (0).toFixed(Math.max(0, d.n - 1)) + '\u00D710^0';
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
  const sign = z.im < 0 ? '\u2212' : '+';
  if (z.re === 0) return (z.im < 0 ? '\u2212' : '') + im + 'i';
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
  const s = f.p < 0 ? '\u2212' : '';
  const P = Math.abs(f.p);
  if (improper || P < f.q) return s + P + '\u231F' + f.q;
  const w = Math.floor(P / f.q);
  const r = P - w * f.q;
  return s + w + '\u231F' + r + '\u231F' + f.q;
}
function fmtDMS(v) {
  const s = v < 0 ? '\u2212' : '';
  let x = Math.abs(v);
  let dg = Math.floor(x);
  let rem = (x - dg) * 60;
  let mn = Math.floor(rem);
  let sc = (rem - mn) * 60;
  sc = Math.round(sc * 100) / 100;
  if (sc >= 60) { sc -= 60; mn += 1; }
  if (mn >= 60) { mn -= 60; dg += 1; }
  return s + dg + '\u00B0' + mn + '\u00B0' + (Number.isInteger(sc) ? sc : sc.toFixed(2)) + '\u00B0';
}

// ---------- decode (a = base trick) ----------
function decodeInt(n, base) {
  const r = Math.round(n);
  if (Math.abs(n - r) > 1e-6 * Math.max(1, Math.abs(n))) return { ok: false };
  let m = r;
  const cs = [];
  let g = 0;
  while (m !== 0 && g++ < 12) {
    let rem = ((m % base) + base) % base;
    if (rem > base / 2) rem -= base;
    cs.push(rem);
    m = (m - rem) / base;
  }
  if (g >= 12) return { ok: false };
  if (!cs.length) cs.push(0);
  return { ok: true, cs };
}
const SUP = { 0: '\u2070', 1: '', 2: '\u00B2', 3: '\u00B3', 4: '\u2074', 5: '\u2075', 6: '\u2076' };
function polyStr(cs, sym) {
  const parts = [];
  for (let k = cs.length - 1; k >= 0; k--) {
    const c = cs[k];
    if (c === 0) continue;
    const mag = Math.abs(c);
    let term;
    if (k === 0) term = String(mag);
    else {
      const co = mag === 1 ? '' : String(mag);
      term = co + sym + (k >= 2 ? (SUP[k] || '^' + k) : '');
    }
    if (!parts.length) parts.push((c < 0 ? '\u2212' : '') + term);
    else parts.push((c < 0 ? ' \u2212 ' : ' + ') + term);
  }
  if (!parts.length) return '0';
  return parts.join('');
}
function decodeComplex(z, base, sym) {
  const re = decodeInt(z.re, base);
  const im = decodeInt(z.im, base);
  if (!re.ok || !im.ok) return { ok: false };
  const reP = polyStr(re.cs, sym);
  const imP = polyStr(im.cs, sym);
  const hasIm = im.cs.some((c) => c !== 0);
  let full;
  if (!hasIm) full = reP;
  else if (re.cs.every((c) => c === 0)) full = '(' + imP + ')\u00B7b';
  else full = reP + ' + (' + imP + ')\u00B7b';
  return { ok: true, reP, imP: hasIm ? imP : null, full };
}

// ---------- scientific constants (fx-50FH set, CODATA 1998 as used by that generation) ----------
const CONSTS = [
  ['01', 'mp', 1.67262158e-27], ['02', 'mn', 1.67492716e-27], ['03', 'me', 9.10938188e-31], ['04', 'm\u03BC', 1.88353109e-28],
  ['05', 'a0', 5.291772083e-11], ['06', 'h', 6.62606876e-34], ['07', '\u03BCN', 5.05078317e-27], ['08', '\u03BCB', 9.27400899e-24],
  ['09', '\u0127', 1.054571596e-34], ['10', '\u03B1', 7.297352533e-3], ['11', 're', 2.817940285e-15], ['12', '\u03BBc', 2.426310215e-12],
  ['13', '\u03B3p', 2.6752212e8], ['14', '\u03BBcp', 1.321409847e-15], ['15', '\u03BBcn', 1.319590898e-15], ['16', 'R\u221E', 1.0973731568549e7],
  ['17', 'u', 1.66053873e-27], ['18', '\u03BCp', 1.410606633e-26], ['19', '\u03BCe', -9.28476362e-24], ['20', '\u03BCn', -9.6623640e-27],
  ['21', '\u03BC\u03BC', -4.49044813e-26], ['22', 'F', 96485.3415], ['23', 'e\u207B', 1.602176462e-19], ['24', 'NA', 6.02214199e23],
  ['25', 'k', 1.3806503e-23], ['26', 'Vm', 0.022413996], ['27', 'R', 8.314472], ['28', 'C0', 299792458],
  ['29', 'C1', 3.74177107e-16], ['30', 'C2', 0.014387752], ['31', '\u03B50', 8.854187817e-12], ['32', '\u03BC0', 1.2566370614e-6],
  ['33', '\u03C60', 2.067833636e-15], ['34', 'g', 9.80665], ['35', 'G0', 7.748091696e-5], ['36', 'Z0', 376.730313461],
  ['37', 't', 273.15], ['38', 'G', 6.673e-11], ['39', 'atm', 101325], ['40', 'RK', 25812.807572],
];


// ================= UI =================

const P1_TEXT = `?→M:
M=1 ⇒ Goto 1:
?→B: ?→C: ?→D:
?→X: ?→Y: Y−XB→Y ◢
?→M: M−XC→M ◢
?→A: A−XD→A ◢
?→X: XB: ?→B: B−Ans→B ◢
XC: ?→C: C−Ans→C ◢
XD: ?→D: D−Ans→D ◢
YC−BM ◢
YD−BA ◢
Goto 2:
Lbl 1:
?→A: ?→B: ?→C: ?→D: ?→X: ?→Y: ?→M:
BYM−MXC:
?→M: Ans+DMC−MYA:
?→M: Ans+AXM−MDB:
Lbl 2`;

const P2_TEXT = `?→A: ?→B: ?→C:
Lbl 1:
?→D: ?→X: ?→Y:
BY−CX ◢
CD−AY ◢
AX−BD ◢
?→A: ?→B: ?→C:
CX−BY ◢
AY−CD ◢
BD−AX ◢
Goto 1`;

const DET_TEXT = `?→A: ?→B: ?→C: ?→D: ?→X: ?→Y: ?→M:
BYM−MXC:
?→M: Ans+DMC−MYA:
?→M: Ans+AXM−MDB`;

const LIBRARY = [
  { title: '消元＋行列式（合體）', mode: 'CMPLX', text: P1_TEXT, by: '本站', note: '選單入 1＝3×3 行列式（9 個數逐行入）；入 0＝fraction-free 消元（行一尾 3 個 → 每行 aₖ bₖ（出）cₖ（出）dₖ（出），行三入完自動彈最底行）。配 a=1000、b=i 玩 parametric 題。' },
  { title: 'Adjugate 3×3（逆矩陣用）', mode: 'CMPLX', text: P2_TEXT, by: '本站', note: '1→2→3→1 或 2→3→1→2 入數，每批 output＝「唔喺場嗰行」對應嘅直行；A⁻¹ = adj ÷ det（det 用上面個程式計，除法留喺紙上先保得住 encode）。' },
  { title: '三階行列式（WebCal C1 原版）', mode: 'CMPLX', text: DET_TEXT, by: 'WebCal', link: 'https://webcal.freetzi.com/casio.fx-50FH/determinant.htm', note: '63 bytes 原裝版，一行行入 9 個數，尾二自動出答案。CMPLX 模式輸入就食到複數。' },
];

const COL = {
  page: '#1C1F24', body: '#2E3239', bodyEdge: '#15181D',
  lcd: '#C9D5BA', ink: '#182312', inkDim: 'rgba(24,35,18,0.5)',
  keyL: '#DCDCD3', keyLtx: '#22252B', keyD: '#4A4E57', keyDtx: '#EDECE6',
  keyNum: '#26282E', gold: '#E6A33F', red: '#D2574B', silk: '#9098A6',
  panel: '#262A30', line: '#3A3F48',
};
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

function Seg({ opts, val, onPick }) {
  return (
    <div className="flex rounded-md overflow-hidden" style={{ border: '1px solid ' + COL.line }}>
      {opts.map((o) => (
        <button key={o} onClick={() => onPick(o)} className="px-2.5 py-1 text-[11px] tracking-wider" style={{ background: val === o ? COL.gold : 'transparent', color: val === o ? '#241B08' : COL.silk, fontFamily: MONO }}>{o}</button>
      ))}
    </div>
  );
}

function HKey({ def, onPress, h }) {
  const bg = def.accent ? COL.red : def.num ? COL.keyNum : def.light ? COL.keyL : COL.keyD;
  const tx = def.accent ? '#fff' : def.light ? COL.keyLtx : COL.keyDtx;
  return (
    <div className={'flex flex-col min-w-0' + (def.span ? ' col-span-' + def.span : '')}>
      <div className="flex justify-between px-0.5" style={{ height: 12, lineHeight: '12px' }}>
        <span style={{ color: COL.gold, fontSize: 8, whiteSpace: 'nowrap', overflow: 'hidden' }}>{def.s || ''}</span>
        <span style={{ color: COL.red, fontSize: 8, whiteSpace: 'nowrap', overflow: 'hidden', marginLeft: 2 }}>{def.a || ''}</span>
      </div>
      <button
        onClick={() => onPress(def)}
        className="rounded-md active:translate-y-px w-full"
        style={{ height: h || 32, background: bg, color: tx, fontSize: def.fs || 14, fontFamily: MONO, border: '1px solid ' + COL.bodyEdge, boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.3)', padding: 0 }}
      >{def.lab}</button>
    </div>
  );
}

export default function Fx50Sim() {
  const [view, setView] = useState('calc');
  const [mode, setMode] = useState('CMPLX');
  const [ang, setAng] = useState('D');
  const [dispSt, setDispSt] = useState({ kind: 'Norm', n: 1 });
  const [shift, setShift] = useState(false);
  const [alpha, setAlpha] = useState(false);
  const [hyp, setHyp] = useState(false);
  const [rclP, setRclP] = useState(null);
  const [overlay, setOverlay] = useState(null);
  const [toast, setToast] = useState('');
  const [calcInput, setCalcInput] = useState('');
  const [calcResult, setCalcResult] = useState(null);
  const [fracView, setFracView] = useState(null);
  const [dmsView, setDmsView] = useState(false);
  const [showIm, setShowIm] = useState(false);
  const [history, setHistory] = useState([]);
  const [histIdx, setHistIdx] = useState(null);
  const [sd, setSd] = useState([]);
  const [progs, setProgs] = useState([
    { name: '消元＋行列式', mode: 'CMPLX', text: P1_TEXT },
    { name: 'Adjugate 3×3', mode: 'CMPLX', text: P2_TEXT },
    { name: '（空）', mode: 'CMPLX', text: '' },
    { name: '（空）', mode: 'CMPLX', text: '' },
  ]);
  const [editIdx, setEditIdx] = useState(null);
  const [run, setRun] = useState(null);
  const [runInput, setRunInput] = useState('');
  const [decodeTxt, setDecodeTxt] = useState('');
  const [decodeBase, setDecodeBase] = useState(1000);
  const [decodeOut, setDecodeOut] = useState(null);
  const [importTxt, setImportTxt] = useState('');
  const [importName, setImportName] = useState('');
  const [importMode, setImportMode] = useState('CMPLX');

  const varsRef = useRef({});
  const ansRef = useRef(C(0));
  const runnerRef = useRef(null);
  const editorRef = useRef(null);
  const calcInRef = useRef(null);
  const decodeRef = useRef(null);

  function applyDisp(kind, n) { setDisp(kind, n); setDispSt({ kind, n }); }
  const statMode = mode === 'SD' || mode === 'REG';
  function calcEnvMode() { return statMode ? 'COMP' : mode; }
  function statEnv() { return statMode ? { freq: true, list: sd } : null; }
  function T(msg) { setToast(msg); }
  function clearResultViews() { setCalcResult(null); setFracView(null); setDmsView(false); setShowIm(false); }

  // ---------- input editing ----------
  function ins(text) {
    clearResultViews();
    const el = calcInRef.current;
    if (!el) { setCalcInput((v) => v + text); return; }
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? s;
    const nv = el.value.slice(0, s) + text + el.value.slice(e);
    setCalcInput(nv);
    requestAnimationFrame(() => { el.focus({ preventScroll: true }); el.selectionStart = el.selectionEnd = s + text.length; });
  }
  function doDel() {
    clearResultViews();
    const el = calcInRef.current;
    if (!el) { setCalcInput((v) => v.slice(0, -1)); return; }
    const s = el.selectionStart ?? calcInput.length;
    const e = el.selectionEnd ?? s;
    let nv, pos;
    if (s === e && s > 0) { nv = el.value.slice(0, s - 1) + el.value.slice(e); pos = s - 1; }
    else { nv = el.value.slice(0, s) + el.value.slice(e); pos = s; }
    setCalcInput(nv);
    requestAnimationFrame(() => { el.focus({ preventScroll: true }); el.selectionStart = el.selectionEnd = pos; });
  }
  function moveCaret(d) {
    const el = calcInRef.current;
    if (!el) return;
    const pos = Math.max(0, Math.min(el.value.length, (el.selectionStart ?? 0) + d));
    el.focus({ preventScroll: true });
    el.selectionStart = el.selectionEnd = pos;
  }
  function histStep(d) {
    if (!history.length) return;
    let i = histIdx == null ? history.length : histIdx;
    i = Math.max(0, Math.min(history.length, i + d));
    setHistIdx(i);
    clearResultViews();
    setCalcInput(i >= history.length ? '' : history[i]);
  }

  // ---------- calc ----------
  function evalText(src, useMode) {
    const toks = tokenize(src);
    if (!toks.length) return null;
    const env = { vars: varsRef.current, mode: useMode, ang, Ans: () => ansRef.current, stat: statEnv() };
    const stoIdx = toks.findIndex((t) => t.k === 'sto');
    if (stoIdx >= 0) {
      if (stoIdx !== toks.length - 2 || toks[toks.length - 1].k !== 'id') throw SynErr();
      const pf = parseExprF(toks.slice(0, stoIdx));
      const val = chk(ev(pf.ast, env));
      varsRef.current[toks[toks.length - 1].v] = val;
      return { val, frac: pf.frac, tag: '→' + toks[toks.length - 1].v };
    }
    const pf = parseExprF(toks);
    return { val: chk(ev(pf.ast, env)), frac: pf.frac };
  }
  function calcExe() {
    const src = calcInput.trim();
    if (!src) return;
    try {
      const r = evalText(src, calcEnvMode());
      if (!r) return;
      ansRef.current = r.val;
      const fr = r.frac && r.val.im === 0 && toFrac(r.val.re);
      setCalcResult({ val: r.val, tag: r.tag });
      setFracView(fr ? 'mixed' : null);
      setShowIm(false); setDmsView(false);
      setHistory((h) => [...h.slice(-19), src]);
      setHistIdx(null);
    } catch (e) {
      setCalcResult({ err: e.calc || 'Syntax ERROR' });
    }
  }
  function doRclSto(letter) {
    try {
      if (rclP === 'sto') {
        let val;
        if (calcInput.trim()) { const r = evalText(calcInput.trim(), calcEnvMode()); val = r.val; }
        else val = ansRef.current;
        varsRef.current[letter] = val;
        ansRef.current = val;
        setCalcResult({ val, tag: '→' + letter });
      } else {
        const val = varsRef.current[letter] || C(0);
        ansRef.current = val;
        setCalcResult({ val, tag: letter + '=' });
      }
      setFracView(null); setDmsView(false); setShowIm(false);
    } catch (e) { setCalcResult({ err: e.calc || 'Syntax ERROR' }); }
  }
  function doMplus(sign) {
    try {
      let val;
      if (calcInput.trim()) { const r = evalText(calcInput.trim(), calcEnvMode()); val = r.val; }
      else val = ansRef.current;
      const m = varsRef.current.M || C(0);
      varsRef.current.M = chk(sign > 0 ? { re: m.re + val.re, im: m.im + val.im } : { re: m.re - val.re, im: m.im - val.im });
      ansRef.current = val;
      setCalcResult({ val, tag: sign > 0 ? 'M+' : 'M−' });
      setCalcInput('');
    } catch (e) { setCalcResult({ err: e.calc || 'Syntax ERROR' }); }
  }
  // ---------- SD ----------
  function sdEval(txt) {
    const toks = tokenize(txt);
    const env = { vars: varsRef.current, mode: 'COMP', ang, Ans: () => ansRef.current };
    const z = ev(parseExpr(toks), env);
    if (z.im !== 0) throw MathErr();
    return z.re;
  }
  function sdDT() {
    try {
      const src = calcInput.trim();
      if (!src) return;
      const parts = parseDTexprs(tokenize(src));
      const env = { vars: varsRef.current, mode: 'COMP', ang, Ans: () => ansRef.current, stat: statEnv() };
      const xv = ev(parts.x, env);
      if (xv.im !== 0) throw MathErr();
      let yv = null;
      if (parts.y) { const t = ev(parts.y, env); if (t.im !== 0) throw MathErr(); yv = t.re; }
      let fv = 1;
      if (parts.f) { const t = ev(parts.f, env); if (t.im !== 0 || t.re <= 0) throw MathErr(); fv = t.re; }
      const list = [...sd, { x: xv.re, y: yv, f: fv }];
      setSd(list);
      setCalcInput('');
      setCalcResult({ info: 'n= ' + list.reduce((a, d) => a + d.f, 0) });
    } catch (e) { setCalcResult({ err: e.calc || 'Syntax ERROR' }); }
  }
  function sdCL() {
    if (!sd.length) { setCalcResult({ info: 'n= 0' }); return; }
    const list = sd.slice(0, -1);
    setSd(list);
    setCalcResult({ info: 'n= ' + list.reduce((a, d) => a + d.f, 0) });
  }
  function sdStats() {
    const n = sd.reduce((a, d) => a + d.f, 0);
    const sx = sd.reduce((a, d) => a + d.f * d.x, 0);
    const sxx = sd.reduce((a, d) => a + d.f * d.x * d.x, 0);
    return { n, sx, sxx };
  }
  function sdOut(name) {
    const { n, sx, sxx } = sdStats();
    try {
      let v;
      if (name === 'n') v = n;
      else if (name === 'Σx') v = sx;
      else if (name === 'Σx²') v = sxx;
      else {
        if (n === 0) throw MathErr();
        const mean = sx / n;
        if (name === 'x̄') v = mean;
        else if (name === 'xσn') v = Math.sqrt(Math.max(0, sxx / n - mean * mean));
        else { if (n < 2) throw MathErr(); v = Math.sqrt(Math.max(0, (sxx - n * mean * mean) / (n - 1))); }
      }
      const val = C(v);
      ansRef.current = val;
      setCalcResult({ val, tag: name + '=' });
      setFracView(null); setDmsView(false); setShowIm(false);
    } catch (e) { setCalcResult({ err: e.calc || 'Math ERROR' }); }
    setOverlay(null);
  }

  // ---------- key press ----------
  function press(def) {
    const wasS = shift, wasA = alpha, wasH = hyp;
    if (def.id === 'shift') { setShift((s) => !s); setAlpha(false); return; }
    if (def.id === 'alpha') { setAlpha((a) => !a); setShift(false); return; }
    setShift(false); setAlpha(false); setToast('');
    if (rclP && def.letter) { doRclSto(def.letter); setRclP(null); return; }
    if (rclP && def.id !== 'rcl') setRclP(null);
    if (wasH && ['sin', 'cos', 'tan'].includes(def.id)) { setHyp(false); ins(def.id + (wasS ? 'h⁻¹(' : 'h(')); return; }
    switch (def.id) {
      case 'left': moveCaret(-1); return;
      case 'right': moveCaret(1); return;
      case 'up': histStep(-1); return;
      case 'down': histStep(1); return;
      case 'mode': setOverlay(wasS ? 'setup' : 'mode'); return;
      case 'on':
        setOverlay(null); setRclP(null); setHyp(false);
        setCalcInput(''); clearResultViews();
        return;
      case 'prog':
        if (wasS) { setOverlay(null); setEditIdx(null); return; }
        setView('prog'); return;
      case 'fmla': T('內置程式庫（23條公式）未支援——prompt 格式冇官方頁可核對，驚做錯誤導你。'); return;
      case 'hyp': if (wasA) { ins('C'); return; } setHyp((h) => !h); return;
      case 'rcl': setRclP(wasS ? 'sto' : 'rcl'); return;
      case 'abc':
        if (wasS) { if (calcResult && calcResult.val && calcResult.val.im === 0 && toFrac(calcResult.val.re)) { setFracView('improper'); setDmsView(false); } else ins('⌟'); return; }
        if (!calcInput.trim() && calcResult && calcResult.val && calcResult.val.im === 0) {
          const f = toFrac(calcResult.val.re);
          if (f) { setDmsView(false); setFracView((v) => (v === null ? 'mixed' : v === 'mixed' ? 'improper' : null)); return; }
        }
        ins('⌟'); return;
      case 'dms':
        if (wasA) { ins('B'); return; }
        if (!calcInput.trim() && calcResult && calcResult.val && calcResult.val.im === 0) { setFracView(null); setDmsView((d) => !d); return; }
        ins('°'); return;
      case 'mplus':
        if (wasA) { ins('M'); return; }
        if (statMode) { wasS ? sdCL() : sdDT(); return; }
        doMplus(wasS ? -1 : 1); return;
      case 'del': doDel(); return;
      case 'ac': setOverlay(null); setRclP(null); setHyp(false); setCalcInput(''); clearResultViews(); return;
      case 'exe':
        if (wasS) { if (calcResult && calcResult.val && calcResult.val.im !== 0) setShowIm((v) => !v); return; }
        calcExe(); return;
      case 'ans':
        if (wasS) { const nx = ang === 'D' ? 'R' : ang === 'R' ? 'G' : 'D'; setAng(nx); T('角度單位：' + (nx === 'D' ? 'Deg' : nx === 'R' ? 'Rad' : 'Gra')); return; }
        ins('Ans'); return;
      case 'k7': if (wasS) { setOverlay('const'); return; } ins('7'); return;
      case 'k1': if (wasS) { setOverlay('ssum'); return; } ins('1'); return;
      case 'k2': if (wasS) { setOverlay('svar'); return; } ins('2'); return;
      case 'k3': if (wasS) { T('P-CMD：程式符號請用「程式」編輯器嘅 chips。'); return; } ins('3'); return;
      case 'eng': if (wasA) { ins('i'); return; } T('ENG 顯示未支援；ALPHA 先至係 i。'); return;
      case 'lp': ins(wasS ? (mode === 'CMPLX' ? 'arg(' : '%') : '('); return;
      case 'comma': if (wasA) { ins('Y'); return; } ins(wasS ? (mode === 'CMPLX' ? 'Conjg(' : ';') : ','); return;
      default: {
        const txt = wasS ? def.sIns : wasA ? def.aIns : def.ins;
        if (txt != null) { ins(txt); return; }
        if (wasA && def.aToast) { T(def.aToast); return; }
        if (def.ins != null) ins(def.ins);
      }
    }
  }

  // ---------- key rows ----------
  const R1 = [
    { id: 'prog', lab: 'Prog', s: 'EXIT', light: true, fs: 12 },
    { id: 'fmla', lab: 'FMLA', light: true, fs: 12 },
    { id: 'sp1', lab: '', spacer: true },
    { id: 'sp2', lab: '', spacer: true },
    { id: 'xinv', lab: 'x⁻¹', s: 'x!', ins: '⁻¹', sIns: '!' },
    { id: 'xcu', lab: 'x³', s: '³√', ins: '³', sIns: '³√(' },
  ];
  const R2 = [
    { id: 'abc', lab: 'a b/c', s: 'd/c', fs: 11 },
    { id: 'sqrt', lab: '√', ins: '√(' },
    { id: 'sq', lab: 'x²', ins: '²' },
    { id: 'pow', lab: '^', s: 'ˣ√', ins: '^', sIns: 'ˣ√' },
    { id: 'log', lab: 'log', s: '10ˣ', ins: 'log(', sIns: '10^(', fs: 12 },
    { id: 'ln', lab: 'ln', s: 'eˣ', a: 'e', ins: 'ln(', sIns: 'e^(', aIns: 'e', fs: 12 },
  ];
  const R3 = [
    { id: 'neg', lab: '(−)', a: 'A', ins: '−', aIns: 'A', letter: 'A', fs: 12 },
    { id: 'dms', lab: '°′″', a: 'B', letter: 'B', fs: 11 },
    { id: 'hyp', lab: 'hyp', a: 'C', letter: 'C', fs: 11 },
    { id: 'sin', lab: 'sin', s: 'sin⁻¹', a: 'D', ins: 'sin(', sIns: 'sin⁻¹(', aIns: 'D', letter: 'D', fs: 12 },
    { id: 'cos', lab: 'cos', s: 'cos⁻¹', a: 'E', ins: 'cos(', sIns: 'cos⁻¹(', aToast: 'E 係 BASE-N 十六進制位，未支援。', fs: 12 },
    { id: 'tan', lab: 'tan', s: 'tan⁻¹', a: 'F', ins: 'tan(', sIns: 'tan⁻¹(', aToast: 'F 係 BASE-N 十六進制位，未支援。', fs: 12 },
  ];
  const R4 = [
    { id: 'rcl', lab: 'RCL', s: 'STO', fs: 11 },
    { id: 'eng', lab: 'ENG', a: 'i', aIns: 'i', fs: 11 },
    { id: 'lp', lab: '(', s: '% / arg' },
    { id: 'rp', lab: ')', s: 'Abs', a: 'X', ins: ')', sIns: 'Abs(', aIns: 'X', letter: 'X' },
    { id: 'comma', lab: ',', s: '; / Conjg', a: 'Y', letter: 'Y' },
    { id: 'mplus', lab: statMode ? 'DT' : 'M+', s: statMode ? 'CL' : 'M−', a: 'M', letter: 'M', fs: 12 },
  ];
  const R5 = [
    { id: 'k7', lab: '7', s: 'CONST', num: true },
    { id: 'k8', lab: '8', ins: '8', num: true },
    { id: 'k9', lab: '9', ins: '9', num: true },
    { id: 'del', lab: 'DEL', accent: true, fs: 12 },
    { id: 'ac', lab: 'AC', accent: true, fs: 12 },
  ];
  const R6 = [
    { id: 'k4', lab: '4', ins: '4', num: true },
    { id: 'k5', lab: '5', ins: '5', num: true },
    { id: 'k6', lab: '6', ins: '6', num: true },
    { id: 'mul', lab: '×', s: 'nPr', ins: '×', sIns: 'nPr', num: true },
    { id: 'div', lab: '÷', s: 'nCr', ins: '÷', sIns: 'nCr', num: true },
  ];
  const R7 = [
    { id: 'k1', lab: '1', s: 'S-SUM', num: true },
    { id: 'k2', lab: '2', s: 'S-VAR', num: true },
    { id: 'k3', lab: '3', s: 'P-CMD', num: true },
    { id: 'plus', lab: '+', s: 'Pol(', ins: '+', sIns: 'Pol(', num: true },
    { id: 'minus', lab: '−', s: 'Rec(', ins: '−', sIns: 'Rec(', num: true },
  ];
  const R8 = [
    { id: 'k0', lab: '0', s: 'Rnd', ins: '0', sIns: 'Rnd(', num: true },
    { id: 'dot', lab: '·', s: 'Ran#', ins: '.', sIns: 'Ran#', num: true },
    { id: 'exp', lab: 'EXP', s: 'π', ins: 'ᴇ', sIns: 'π', num: true, fs: 12 },
    { id: 'ans', lab: 'Ans', s: 'DRG▸', num: true, fs: 12 },
    { id: 'exe', lab: 'EXE', s: 'Re⇔Im', light: true, fs: 13 },
  ];

  function constStr(v) {
    const a = Math.abs(v);
    if (a >= 0.001 && a < 1e10) return '(' + String(v).replace('-', '−') + ')';
    const e = Math.floor(Math.log10(a));
    let m = v / Math.pow(10, e);
    m = Number(m.toPrecision(10));
    return '(' + String(m).replace('-', '−') + 'ᴇ' + (e < 0 ? '−' : '') + Math.abs(e) + ')';
  }

  // ---------- runner ----------
  function drive(runner) {
    const evn = runUntil(runner);
    if (evn.ev === 'input') setRun((r) => ({ ...r, status: 'input', promptVar: evn.v, inputErr: null }));
    else if (evn.ev === 'disp') setRun((r) => ({ ...r, status: 'disp', val: evn.val, log: [...r.log, { tag: 'Disp', val: evn.val }] }));
    else if (evn.ev === 'done') { ansRef.current = evn.val; setRun((r) => ({ ...r, status: 'done', val: evn.val, log: [...r.log, { tag: 'Ans', val: evn.val }] })); }
    else if (evn.ev === 'err') setRun((r) => ({ ...r, status: 'err', msg: evn.msg }));
    else setRun((r) => ({ ...r, status: 'busy' }));
  }
  function startRun(idx) {
    try {
      const prog = compileProgram(progs[idx].text);
      const runner = new Runner(prog, progs[idx].mode, varsRef.current, ang);
      runner.ans = ansRef.current;
      runnerRef.current = runner;
      setRunInput('');
      setRun({ idx, status: 'run', promptVar: null, val: null, msg: '', log: [], inputErr: null });
      setView('prog');
      drive(runner);
    } catch (e) {
      setRun({ idx, status: 'err', msg: e.calc || 'Syntax ERROR', log: [] });
      setView('prog');
    }
  }
  function submitRunInput() {
    const runner = runnerRef.current;
    if (!runner || runner.waitVar == null) return;
    try {
      const toks = tokenize(runInput);
      if (!toks.length) return;
      const env = { vars: varsRef.current, mode: runner.mode, ang, Ans: () => runner.ans };
      const val = chk(ev(parseExpr(toks), env));
      const tag = runner.waitVar + '?';
      runner.provideInput(val);
      setRun((r) => ({ ...r, log: [...r.log, { tag, val }], inputErr: null }));
      setRunInput('');
      drive(runner);
    } catch (e) {
      setRun((r) => ({ ...r, inputErr: e.calc || 'Syntax ERROR' }));
    }
  }
  function stopRun() { runnerRef.current = null; setRun(null); setRunInput(''); }

  // ---------- decode ----------
  function doDecode(txt, base) {
    try {
      const toks = tokenize(txt);
      if (!toks.length) { setDecodeOut(null); return; }
      const env = { vars: {}, mode: 'CMPLX', ang: 'D', Ans: () => C(0) };
      const z = ev(parseExpr(toks), env);
      const d = decodeComplex(z, base, 'a');
      setDecodeOut(d.ok ? d : { ok: false });
    } catch (e) { setDecodeOut({ ok: false }); }
  }
  function decodeFromLog(val) {
    const txt = fmtC(val).replace(/\s/g, '');
    setDecodeTxt(txt);
    doDecode(txt, decodeBase);
    if (decodeRef.current) decodeRef.current.open = true;
    setTimeout(() => { if (decodeRef.current) decodeRef.current.scrollIntoView({ block: 'nearest' }); }, 0);
  }
  function insertAtCursor(text) {
    const el = editorRef.current;
    if (!el) return;
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? s;
    const nv = el.value.slice(0, s) + text + el.value.slice(e);
    setProgs((ps) => ps.map((p, i) => (i === editIdx ? { ...p, text: nv } : p)));
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = s + text.length; });
  }

  // ---------- LCD ----------
  let l1 = '', l2 = '', l2Err = false;
  const badges = [];
  if (shift) badges.push('S');
  if (alpha) badges.push('A');
  if (hyp) badges.push('hyp');
  if (rclP) badges.push(rclP === 'sto' ? 'STO' : 'RCL');
  const mv = varsRef.current.M;
  if (mv && (mv.re !== 0 || mv.im !== 0)) badges.push('M');
  badges.push(ang === 'D' ? 'D' : ang === 'R' ? 'R' : 'G');
  if (dispSt.kind !== 'Norm') badges.push(dispSt.kind + dispSt.n);
  if (run) {
    badges.push('P' + (run.idx + 1));
    if (progs[run.idx].mode === 'CMPLX') badges.push('CMPLX');
    if (run.status === 'input') { l1 = (run.promptVar || '') + '?'; }
    else if (run.status === 'disp') { badges.push('Disp'); l2 = fmtC(run.val); }
    else if (run.status === 'done') { l2 = fmtC(run.val); }
    else if (run.status === 'err') { l2 = run.msg; l2Err = true; }
    else if (run.status === 'busy') { l2 = '行咗200,000步…停咗'; l2Err = true; }
  } else {
    if (mode !== 'COMP') badges.push(mode);
    l1 = calcInput.length > 24 ? '…' + calcInput.slice(-23) : calcInput;
    if (calcResult) {
      if (calcResult.err) { l2 = calcResult.err; l2Err = true; }
      else if (calcResult.info) l2 = calcResult.info;
      else {
        const z = calcResult.val;
        if (calcResult.tag) l1 = calcResult.tag;
        if (z.im !== 0) { badges.push(showIm ? 'Im' : 'Re'); l2 = showIm ? fmtReal(z.im) + 'i' : fmtReal(z.re); }
        else if (dmsView) l2 = fmtDMS(z.re);
        else if (fracView) { l2 = fmtFrac(z.re, fracView === 'improper') || fmtReal(z.re); }
        else l2 = fmtReal(z.re);
      }
    }
  }

  const totalBytes = progs.reduce((a, p) => a + (byteEstimate(p.text) || 0), 0);
  const editorChips = ['?→', '→', ':', '◢', '⇒', '=', '≠', '≥', '≤', '>', '<', 'i', '²', '√(', 'Ans', 'Lbl ', 'Goto ', 'While ', 'WhileEnd', 'If ', 'Then', 'Else', 'IfEnd', 'For ', 'To ', 'Step ', 'Next', 'Break', '!', 'nPr', 'nCr', '⌟', 'ᴇ'];
  const runChips = ['i', '²', '−', '+', '√(', 'Ans', '1000', '⌟', 'ᴇ'];

  function OverlayBtn({ lab, onTap, dim }) {
    return <button onClick={onTap} className="px-3 py-2 rounded-md text-[13px] active:translate-y-px" style={{ background: dim ? COL.panel : COL.keyD, color: dim ? COL.silk : COL.keyDtx, border: '1px solid ' + COL.line, fontFamily: MONO }}>{lab}</button>;
  }

  return (
    <div className="min-h-screen w-full py-5 px-3" style={{ background: COL.page }}>
      <div className="mx-auto" style={{ maxWidth: 430 }}>
        <div className="mb-4 px-1">
          <h1 className="text-[20px] font-bold" style={{ color: '#E9E8E2' }}>fx-50FH II 模擬器</h1>
          <p className="mt-1 text-[12px] leading-5" style={{ color: COL.silk }}>香港 DSE 准用計數機網上模擬版：程式、複數、統計模式，連 a=1000／b=i 解碼器。規格參考 WebCal 計數機網站。</p>
        </div>
        {/* ============ machine ============ */}
        <div className="rounded-[24px] p-4 pb-5" style={{ background: COL.body, border: '1px solid ' + COL.bodyEdge, boxShadow: '0 18px 40px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)' }}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-[15px] font-bold tracking-[0.28em]" style={{ color: '#E9E8E2' }}>CASIO</div>
              <div className="text-[10px] tracking-[0.18em] uppercase" style={{ color: COL.silk }}>fx-50FH II · H.K.E.A.A. · simulator</div>
            </div>
            <div className="flex rounded-sm overflow-hidden" style={{ border: '1px solid ' + COL.bodyEdge }}>
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="w-6 h-4" style={{ background: 'linear-gradient(160deg,#33395A 0%,#20243B 70%)', borderLeft: k ? '1px solid #101322' : 'none' }} />
              ))}
            </div>
          </div>

          {/* LCD */}
          <div className="rounded-lg px-3 pt-1.5 pb-2.5" style={{ background: COL.lcd, border: '1px solid #6E7A62', boxShadow: 'inset 0 3px 10px rgba(30,42,22,0.45)' }}>
            <div className="flex gap-2 justify-end min-h-[14px] flex-wrap">
              {badges.map((b, i) => (
                <span key={b + i} className="text-[10px] font-bold tracking-wider" style={{ color: COL.inkDim, fontFamily: MONO }}>{b}</span>
              ))}
            </div>
            <div className="min-h-[18px] text-[13px] whitespace-nowrap overflow-hidden" style={{ color: COL.ink, fontFamily: MONO, letterSpacing: 0.5 }}>{l1}</div>
            <div className="text-right whitespace-nowrap overflow-x-auto" style={{ color: l2Err ? '#5A1F16' : COL.ink, fontFamily: MONO, fontSize: (l2 || '').length > 15 ? 17 : 24, fontWeight: 600, letterSpacing: 0.5, minHeight: 30 }}>{l2 || '\u00A0'}</div>
          </div>

          {/* view tabs */}
          <div className="flex items-center justify-between mt-3">
            <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: COL.silk }}>{view === 'calc' ? (mode + ' · ' + (ang === 'D' ? 'Deg' : ang === 'R' ? 'Rad' : 'Gra')) : 'Program'}</div>
            <div className="flex rounded-md overflow-hidden" style={{ border: '1px solid ' + COL.line }}>
              {[['calc', '計算'], ['prog', '程式']].map(([k, lab]) => (
                <button key={k} onClick={() => setView(k)} className="px-3.5 py-1 text-[13px]" style={{ background: view === k ? COL.keyL : 'transparent', color: view === k ? COL.keyLtx : COL.silk }}>{lab}</button>
              ))}
            </div>
          </div>

          {/* ============ calc view ============ */}
          {view === 'calc' && !overlay && (
            <div className="mt-3 select-none">
              {/* top control row */}
              <div className="grid grid-cols-6 gap-1 items-end">
                <HKey def={{ id: 'shift', lab: 'SHIFT', fs: 9, light: shift }} onPress={press} h={26} />
                <HKey def={{ id: 'alpha', lab: 'ALPHA', fs: 9, light: alpha }} onPress={press} h={26} />
                <HKey def={{ id: 'left', lab: '◀', fs: 11 }} onPress={press} h={26} />
                <div className="flex flex-col gap-0.5">
                  <button onClick={() => press({ id: 'up' })} className="rounded active:translate-y-px" style={{ height: 12, background: COL.keyD, color: COL.keyDtx, fontSize: 8, border: '1px solid ' + COL.bodyEdge }}>▲</button>
                  <button onClick={() => press({ id: 'down' })} className="rounded active:translate-y-px" style={{ height: 12, background: COL.keyD, color: COL.keyDtx, fontSize: 8, border: '1px solid ' + COL.bodyEdge }}>▼</button>
                </div>
                <HKey def={{ id: 'right', lab: '▶', fs: 11 }} onPress={press} h={26} />
                <HKey def={{ id: 'mode', lab: 'MODE', s: 'SETUP', fs: 9 }} onPress={press} h={26} />
              </div>
              {/* fn rows */}
              {[R1, R2, R3, R4].map((row, ri) => (
                <div key={ri} className="grid grid-cols-6 gap-1 mt-1.5">
                  {row.map((d) => (d.spacer ? <div key={d.id} /> : <HKey key={d.id} def={d} onPress={press} h={30} />))}
                </div>
              ))}
              {/* digit rows */}
              {[R5, R6, R7, R8].map((row, ri) => (
                <div key={ri} className="grid grid-cols-5 gap-1.5 mt-1.5">
                  {row.map((d) => <HKey key={d.id} def={d} onPress={press} h={38} />)}
                </div>
              ))}
              {toast && <div className="mt-2 text-[11px] leading-4" style={{ color: COL.gold }}>{toast}</div>}
              <input
                ref={calcInRef}
                value={calcInput}
                onChange={(e) => { clearResultViews(); setCalcInput(e.target.value); setHistIdx(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') calcExe(); }}
                placeholder="都可以直接打字，Enter = EXE"
                className="w-full mt-2 rounded-md px-3 py-2 text-[15px]"
                style={{ background: COL.panel, color: '#E8E6DF', fontFamily: MONO, border: '1px solid ' + COL.line }}
              />
            </div>
          )}

          {/* ============ overlays ============ */}
          {view === 'calc' && overlay && (
            <div className="mt-3 rounded-lg p-3" style={{ background: COL.panel, border: '1px solid ' + COL.line }}>
              {overlay === 'mode' && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>Mode</div>
                  <div className="flex flex-wrap gap-2">
                    <OverlayBtn lab="1 COMP" onTap={() => { setMode('COMP'); setOverlay(null); }} />
                    <OverlayBtn lab="2 CMPLX" onTap={() => { setMode('CMPLX'); setOverlay(null); }} />
                    <OverlayBtn lab="3 BASE ✗" dim onTap={() => T('BASE-N 未支援。')} />
                    <OverlayBtn lab="4 SD" onTap={() => { setMode('SD'); setSd([]); setOverlay(null); T('入咗 SD：統計資料已清空（真機轉 mode 都係咁）。輸入 x 或 x;f 再撳 DT。'); }} />
                    <OverlayBtn lab="5 REG" onTap={() => { setMode('REG'); setSd([]); setOverlay(null); T('入咗 REG(Lin)：輸入 x,y 或 x,y;f 再撳 DT。回歸系數（a、b、r）暫未支援。'); }} />
                    <OverlayBtn lab="PRG" onTap={() => { setOverlay(null); setView('prog'); }} />
                    <OverlayBtn lab="PCL" onTap={() => setOverlay('pcl')} />
                  </div>
                </div>
              )}
              {overlay === 'pcl' && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>PCL — 清邊個程式？</div>
                  <div className="flex flex-wrap gap-2">
                    {progs.map((p, i) => (
                      <OverlayBtn key={i} lab={'P' + (i + 1)} onTap={() => { setProgs((ps) => ps.map((q, j) => (j === i ? { ...q, text: '', name: '（空）' } : q))); T('P' + (i + 1) + ' 已清除。'); setOverlay(null); }} />
                    ))}
                  </div>
                </div>
              )}
              {overlay === 'setup' && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>Setup</div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[12px]" style={{ color: COL.silk }}>角度</span>
                    <Seg opts={['Deg', 'Rad', 'Gra']} val={ang === 'D' ? 'Deg' : ang === 'R' ? 'Rad' : 'Gra'} onPick={(v) => setAng(v === 'Deg' ? 'D' : v === 'Rad' ? 'R' : 'G')} />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[12px]" style={{ color: COL.silk }}>顯示</span>
                    <OverlayBtn lab="Fix" onTap={() => setOverlay('fixN')} />
                    <OverlayBtn lab="Sci" onTap={() => setOverlay('sciN')} />
                    <OverlayBtn lab="Norm 1" onTap={() => { applyDisp('Norm', 1); setOverlay(null); }} />
                    <OverlayBtn lab="Norm 2" onTap={() => { applyDisp('Norm', 2); setOverlay(null); }} />
                  </div>
                </div>
              )}
              {overlay === 'fixN' && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>Fix 0–9</div>
                  <div className="flex flex-wrap gap-2">{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <OverlayBtn key={n} lab={String(n)} onTap={() => { applyDisp('Fix', n); setOverlay(null); }} />)}</div>
                </div>
              )}
              {overlay === 'sciN' && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>Sci 1–10（0 = 10）</div>
                  <div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => <OverlayBtn key={n} lab={String(n)} onTap={() => { applyDisp('Sci', n === 0 ? 10 : n); setOverlay(null); }} />)}</div>
                </div>
              )}
              {overlay === 'const' && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>CONST（40 個，撳咗插入數值）</div>
                  <div className="grid grid-cols-4 gap-1.5 max-h-56 overflow-y-auto">
                    {CONSTS.map(([id, sym, v]) => (
                      <button key={id} onClick={() => { ins(constStr(v)); setOverlay(null); }} className="rounded-md py-1.5 text-[11px] active:translate-y-px" style={{ background: COL.keyD, color: COL.keyDtx, border: '1px solid ' + COL.bodyEdge, fontFamily: MONO }}>
                        <span style={{ color: COL.silk }}>{id}</span> {sym}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {(overlay === 'ssum' || overlay === 'svar') && (
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] mb-2" style={{ color: COL.silk }}>{overlay === 'ssum' ? 'S-SUM' : 'S-VAR'}{!statMode ? '（要先 MODE 揀 SD／REG）' : ''}</div>
                  <div className="flex flex-wrap gap-2">
                    {(overlay === 'ssum' ? ['Σx²', 'Σx', 'n'] : ['x̄', 'xσn', 'xσn−1']).map((nm) => (
                      <OverlayBtn key={nm} lab={nm} dim={!statMode} onTap={() => { if (!statMode) { T('要先 MODE 揀 SD／REG。'); return; } sdOut(nm === 'xσn−1' ? 'xσn-1' : nm); }} />
                    ))}
                  </div>
                </div>
              )}
              <button onClick={() => setOverlay(null)} className="mt-3 px-3 py-1.5 rounded-md text-[13px]" style={{ background: COL.keyL, color: COL.keyLtx }}>返回（EXIT）</button>
            </div>
          )}

          {/* ============ prog list ============ */}
          {view === 'prog' && !run && editIdx == null && (
            <div className="mt-3">
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-[11px] uppercase tracking-[0.18em]" style={{ color: COL.silk }}>Program</div>
                <div className="text-[11px]" style={{ color: totalBytes > 680 ? COL.red : COL.silk, fontFamily: MONO }}>合共 約{totalBytes} / 680 bytes</div>
              </div>
              <div className="flex flex-col gap-2">
                {progs.map((p, i) => {
                  const b = byteEstimate(p.text);
                  return (
                    <div key={i} className="rounded-lg p-3 flex items-center gap-3" style={{ background: COL.panel, border: '1px solid ' + COL.line }}>
                      <div className="w-8 h-8 rounded-md flex items-center justify-center text-[13px] font-bold" style={{ background: COL.keyD, color: COL.gold, fontFamily: MONO }}>P{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] truncate" style={{ color: '#E8E6DF' }}>{p.name}</div>
                        <div className="text-[11px]" style={{ color: COL.silk, fontFamily: MONO }}>{p.mode} · {b == null ? 'Syntax?' : '約' + b + ' bytes'}</div>
                      </div>
                      {p.text.trim() !== '' && (
                        <button onClick={() => startRun(i)} className="px-3 py-1.5 rounded-md text-[13px] font-medium active:translate-y-px" style={{ background: COL.gold, color: '#241B08' }}>執行</button>
                      )}
                      <button onClick={() => setEditIdx(i)} className="px-3 py-1.5 rounded-md text-[13px] active:translate-y-px" style={{ background: COL.keyD, color: COL.keyDtx }}>編輯</button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============ editor ============ */}
          {view === 'prog' && !run && editIdx != null && (
            <div className="mt-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-md flex items-center justify-center text-[13px] font-bold shrink-0" style={{ background: COL.keyD, color: COL.gold, fontFamily: MONO }}>P{editIdx + 1}</div>
                <input
                  value={progs[editIdx].name}
                  onChange={(e) => setProgs((ps) => ps.map((p, i) => (i === editIdx ? { ...p, name: e.target.value } : p)))}
                  className="flex-1 min-w-0 rounded-md px-2 py-1.5 text-[14px]"
                  style={{ background: COL.panel, color: '#E8E6DF', border: '1px solid ' + COL.line }}
                />
                <Seg opts={['COMP', 'CMPLX', 'SD', 'REG']} val={progs[editIdx].mode} onPick={(m) => setProgs((ps) => ps.map((p, i) => (i === editIdx ? { ...p, mode: m } : p)))} />
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-2">
                {editorChips.map((c) => (
                  <button key={c} onClick={() => insertAtCursor(c)} className="px-2.5 py-1.5 rounded-md text-[13px] shrink-0 active:translate-y-px" style={{ background: COL.keyD, color: /^[A-Z]/.test(c) ? COL.gold : COL.keyDtx, fontFamily: MONO, border: '1px solid ' + COL.bodyEdge }}>{c.trim()}</button>
                ))}
              </div>
              <textarea
                ref={editorRef}
                value={progs[editIdx].text}
                onChange={(e) => setProgs((ps) => ps.map((p, i) => (i === editIdx ? { ...p, text: e.target.value } : p)))}
                rows={12}
                spellCheck={false}
                className="w-full rounded-md px-3 py-2 text-[14px] leading-6"
                style={{ background: COL.panel, color: '#E8E6DF', fontFamily: MONO, border: '1px solid ' + COL.line }}
              />
              <div className="flex items-center justify-between mt-2">
                <div className="text-[12px]" style={{ color: COL.silk, fontFamily: MONO }}>
                  {byteEstimate(progs[editIdx].text) == null ? 'Syntax 未完整' : '約' + byteEstimate(progs[editIdx].text) + ' bytes'}
                </div>
                <div className="flex gap-2">
                  {editIdx <= 1 && (
                    <button onClick={() => setProgs((ps) => ps.map((p, i) => (i === editIdx ? { ...p, text: editIdx === 0 ? P1_TEXT : P2_TEXT } : p)))} className="px-3 py-1.5 rounded-md text-[13px]" style={{ background: COL.keyD, color: COL.keyDtx }}>還原原裝</button>
                  )}
                  <button onClick={() => setEditIdx(null)} className="px-3 py-1.5 rounded-md text-[13px] font-medium" style={{ background: COL.gold, color: '#241B08' }}>完成</button>
                </div>
              </div>
            </div>
          )}

          {/* ============ runner ============ */}
          {view === 'prog' && run && (
            <div className="mt-3">
              <div className="flex items-center justify-between mb-2">
                <div className="text-[13px]" style={{ color: '#E8E6DF' }}>
                  <span className="font-bold" style={{ color: COL.gold, fontFamily: MONO }}>P{run.idx + 1}</span>
                  {' · '}{progs[run.idx].name}
                  <span className="text-[11px] ml-2" style={{ color: COL.silk, fontFamily: MONO }}>{progs[run.idx].mode}</span>
                </div>
                <button onClick={stopRun} className="px-3 py-1.5 rounded-md text-[13px] font-medium active:translate-y-px" style={{ background: COL.red, color: '#fff' }}>AC</button>
              </div>

              {run.status === 'input' && (
                <div>
                  <div className="flex gap-1.5 overflow-x-auto pb-2">
                    {runChips.map((c) => (
                      <button key={c} onClick={() => setRunInput((v) => v + c)} className="px-2.5 py-1.5 rounded-md text-[13px] shrink-0 active:translate-y-px" style={{ background: COL.keyD, color: c === 'i' ? COL.gold : COL.keyDtx, fontFamily: MONO, border: '1px solid ' + COL.bodyEdge }}>{c}</button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={runInput}
                      onChange={(e) => setRunInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') submitRunInput(); }}
                      placeholder={(run.promptVar || '') + '?  例如 1000²+2 或 −2+i'}
                      autoFocus
                      className="flex-1 min-w-0 rounded-md px-3 py-2 text-[16px]"
                      style={{ background: COL.panel, color: '#E8E6DF', fontFamily: MONO, border: '1px solid ' + (run.inputErr ? COL.red : COL.line) }}
                    />
                    <button onClick={submitRunInput} className="px-4 rounded-md text-[15px] font-semibold active:translate-y-px" style={{ background: COL.keyL, color: COL.keyLtx }}>EXE</button>
                  </div>
                  {run.inputErr && <div className="mt-1 text-[12px]" style={{ color: COL.red }}>{run.inputErr}，改完再 EXE</div>}
                </div>
              )}

              {run.status === 'disp' && (
                <button onClick={() => drive(runnerRef.current)} className="w-full py-2.5 rounded-md text-[15px] font-semibold active:translate-y-px" style={{ background: COL.keyL, color: COL.keyLtx }}>EXE 繼續</button>
              )}

              {run.status === 'done' && (
                <div className="flex gap-2">
                  <button onClick={() => startRun(run.idx)} className="flex-1 py-2.5 rounded-md text-[14px] font-medium" style={{ background: COL.gold, color: '#241B08' }}>再行一次</button>
                  <button onClick={stopRun} className="flex-1 py-2.5 rounded-md text-[14px]" style={{ background: COL.keyD, color: COL.keyDtx }}>返回</button>
                </div>
              )}

              {(run.status === 'err' || run.status === 'busy') && (
                <button onClick={stopRun} className="w-full py-2.5 rounded-md text-[14px]" style={{ background: COL.keyD, color: COL.keyDtx }}>返回</button>
              )}

              {run.log.length > 0 && (
                <div className="mt-3 rounded-lg overflow-hidden" style={{ border: '1px solid ' + COL.line }}>
                  <div className="px-3 py-1.5 text-[10px] uppercase tracking-[0.18em]" style={{ background: COL.panel, color: COL.silk }}>紀錄（真機冇呢樣嘢）</div>
                  <div className="max-h-56 overflow-y-auto">
                    {run.log.map((e, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-1.5" style={{ borderTop: '1px solid ' + COL.line, background: e.tag === 'Disp' || e.tag === 'Ans' ? 'rgba(230,163,63,0.06)' : 'transparent' }}>
                        <span className="w-12 shrink-0 text-[11px]" style={{ color: e.tag === 'Disp' || e.tag === 'Ans' ? COL.gold : COL.silk, fontFamily: MONO }}>{e.tag}</span>
                        <span className="flex-1 text-[14px] overflow-x-auto whitespace-nowrap" style={{ color: '#E8E6DF', fontFamily: MONO }}>{fmtC(e.val)}</span>
                        {(e.tag === 'Disp' || e.tag === 'Ans') && (
                          <button onClick={() => decodeFromLog(e.val)} className="text-[11px] px-2 py-1 rounded shrink-0" style={{ background: COL.keyD, color: COL.gold }}>解碼</button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ============ decode panel ============ */}
        <details ref={decodeRef} className="mt-4 rounded-xl overflow-hidden" style={{ background: COL.body, border: '1px solid ' + COL.bodyEdge }}>
          <summary className="px-4 py-3 cursor-pointer text-[14px] font-medium list-none flex justify-between items-center" style={{ color: '#E8E6DF' }}>
            <span>解碼器（a = 1000 技）</span>
            <span className="text-[11px]" style={{ color: COL.silk }}>展開 ▾</span>
          </summary>
          <div className="px-4 pb-4">
            <div className="flex gap-2 items-center">
              <input
                value={decodeTxt}
                onChange={(e) => { setDecodeTxt(e.target.value); doDecode(e.target.value, decodeBase); }}
                placeholder="例如 2004997−1003i"
                className="flex-1 min-w-0 rounded-md px-3 py-2 text-[15px]"
                style={{ background: COL.panel, color: '#E8E6DF', fontFamily: MONO, border: '1px solid ' + COL.line }}
              />
              <Seg opts={['100', '1000', '10000']} val={String(decodeBase)} onPick={(v) => { const b = parseInt(v, 10); setDecodeBase(b); doDecode(decodeTxt, b); }} />
            </div>
            <div className="mt-3 rounded-md p-3 text-[15px] leading-7" style={{ background: COL.panel, border: '1px solid ' + COL.line, fontFamily: MONO }}>
              {!decodeOut && <span style={{ color: COL.silk }}>入個數（或者喺紀錄度按「解碼」）</span>}
              {decodeOut && !decodeOut.ok && <span style={{ color: COL.red }}>唔係整數／超出範圍，解唔到</span>}
              {decodeOut && decodeOut.ok && (
                <div>
                  <div style={{ color: '#E8E6DF' }}>實部：{decodeOut.reP}</div>
                  {decodeOut.imP && <div style={{ color: '#E8E6DF' }}>虛部（×b）：{decodeOut.imP}</div>}
                  <div className="mt-1 pt-1" style={{ color: COL.gold, borderTop: '1px dashed ' + COL.line }}>= {decodeOut.full}</div>
                </div>
              )}
            </div>
            <div className="mt-2 text-[11px] leading-5" style={{ color: COL.silk }}>口訣：由右起3位一組；一組大過500就減1000當負數，上一組+1；負數先反號。呢度幫你自動做咗。</div>
          </div>
        </details>

        {/* ============ library ============ */}
        <details className="mt-3 rounded-xl overflow-hidden" style={{ background: COL.body, border: '1px solid ' + COL.bodyEdge }}>
          <summary className="px-4 py-3 cursor-pointer text-[14px] font-medium list-none flex justify-between items-center" style={{ color: '#E8E6DF' }}>
            <span>程式庫</span>
            <span className="text-[11px]" style={{ color: COL.silk }}>展開 ▾</span>
          </summary>
          <div className="px-4 pb-4 flex flex-col gap-3">
            {LIBRARY.map((it, li) => (
              <div key={li} className="rounded-lg p-3" style={{ background: COL.panel, border: '1px solid ' + COL.line }}>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-[14px] font-medium" style={{ color: '#E8E6DF' }}>{it.title}</div>
                  <div className="text-[10px] shrink-0" style={{ color: COL.silk, fontFamily: MONO }}>{it.mode} · 約{byteEstimate(it.text)}B</div>
                </div>
                <div className="mt-1 text-[12px] leading-5" style={{ color: '#C9CDD6' }}>{it.note}</div>
                <div className="mt-1 text-[11px]" style={{ color: COL.silk }}>
                  來源：{it.link ? <a href={it.link} target="_blank" rel="noreferrer" style={{ color: COL.gold }}>{it.by}</a> : it.by}
                </div>
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px]" style={{ color: COL.silk }}>載入去：</span>
                  {[0, 1, 2, 3].map((s) => (
                    <button key={s} onClick={() => { setProgs((ps) => ps.map((p, i) => (i === s ? { name: it.title, mode: it.mode, text: it.text } : p))); T('已載入 P' + (s + 1) + '：' + it.title); setView('prog'); }} className="px-2.5 py-1 rounded-md text-[12px] active:translate-y-px" style={{ background: COL.keyD, color: COL.gold, fontFamily: MONO, border: '1px solid ' + COL.bodyEdge }}>P{s + 1}</button>
                  ))}
                </div>
              </div>
            ))}
            <div className="text-[11px] leading-5" style={{ color: COL.silk }}>想要更多程式？去 <a href="https://webcal.freetzi.com/casio.fx-50FH/fx-50F_Plus.htm" target="_blank" rel="noreferrer" style={{ color: COL.gold }}>WebCal 程式集</a> copy 想要嗰個，用下面「匯入」貼入嚟——原站每個程式都有詳細教學，值得去睇。</div>
          </div>
        </details>

        {/* ============ importer ============ */}
        <details className="mt-3 rounded-xl overflow-hidden" style={{ background: COL.body, border: '1px solid ' + COL.bodyEdge }}>
          <summary className="px-4 py-3 cursor-pointer text-[14px] font-medium list-none flex justify-between items-center" style={{ color: '#E8E6DF' }}>
            <span>匯入 WebCal 程式（貼上即用）</span>
            <span className="text-[11px]" style={{ color: COL.silk }}>展開 ▾</span>
          </summary>
          <div className="px-4 pb-4">
            <textarea
              value={importTxt}
              onChange={(e) => {
                const v = e.target.value;
                setImportTxt(v);
                if (/DT|Σ|max[XY]|min[XY]|FreqOn/.test(v)) setImportMode('REG');
              }}
              rows={6}
              spellCheck={false}
              placeholder="喺 WebCal 網站 copy 段程式貼落嚟——┘、跌咗嘅上標（A2→A²）呢啲會自動執返"
              className="w-full rounded-md px-3 py-2 text-[13px] leading-5"
              style={{ background: COL.panel, color: '#E8E6DF', fontFamily: MONO, border: '1px solid ' + COL.line }}
            />
            {importTxt.trim() && (() => {
              const cleaned = importSiteText(importTxt);
              const b = byteEstimate(cleaned);
              return (
                <div className="mt-2">
                  <div className="rounded-md p-2 max-h-40 overflow-y-auto text-[12px] leading-5 whitespace-pre-wrap" style={{ background: COL.panel, border: '1px solid ' + COL.line, color: '#C9CDD6', fontFamily: MONO }}>{cleaned}</div>
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <input value={importName} onChange={(e) => setImportName(e.target.value)} placeholder="改個名（可留空）" className="rounded-md px-2 py-1.5 text-[13px] flex-1 min-w-[120px]" style={{ background: COL.panel, color: '#E8E6DF', border: '1px solid ' + COL.line }} />
                    <Seg opts={['COMP', 'CMPLX', 'SD', 'REG']} val={importMode} onPick={setImportMode} />
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px]" style={{ color: b == null ? COL.red : COL.silk, fontFamily: MONO }}>{b == null ? 'Syntax 對唔上——可能有未支援嘅指令' : '約' + b + ' bytes ·'}</span>
                    <span className="text-[11px]" style={{ color: COL.silk }}>載入去：</span>
                    {[0, 1, 2, 3].map((s) => (
                      <button key={s} onClick={() => { setProgs((ps) => ps.map((p, i) => (i === s ? { name: importName.trim() || '匯入程式', mode: importMode, text: cleaned } : p))); T('已載入 P' + (s + 1) + '。有 DT／Σ 嗰啲記住用 REG 模式行。'); setView('prog'); }} className="px-2.5 py-1 rounded-md text-[12px] active:translate-y-px" style={{ background: COL.keyD, color: COL.gold, fontFamily: MONO, border: '1px solid ' + COL.bodyEdge }}>P{s + 1}</button>
                    ))}
                  </div>
                </div>
              );
            })()}
            <div className="mt-2 text-[11px] leading-5" style={{ color: COL.silk }}>會自動處理：┘→÷、A2→A²（copy 跌上標）、全形符號。用統計暫存器（DT、Σx、maxX 嗰啲）嘅程式要揀 REG。</div>
          </div>
        </details>

        {/* ============ help ============ */}
        <details className="mt-3 rounded-xl overflow-hidden" style={{ background: COL.body, border: '1px solid ' + COL.bodyEdge }}>
          <summary className="px-4 py-3 cursor-pointer text-[14px] font-medium list-none flex justify-between items-center" style={{ color: '#E8E6DF' }}>
            <span>用法速查</span>
            <span className="text-[11px]" style={{ color: COL.silk }}>展開 ▾</span>
          </summary>
          <div className="px-4 pb-4 text-[13px] leading-6" style={{ color: '#C9CDD6' }}>
            <p className="mb-2"><b style={{ color: COL.gold }}>P1 入 1</b>：行列式。九個數逐行入，尾二自動出答案。</p>
            <p className="mb-2"><b style={{ color: COL.gold }}>P1 入 0</b>：消元。行一尾三個數 → 每行 aₖ bₖ（出）cₖ（出）dₖ（出）；行三入完會自動彈埋最底行兩個數。行一必須 1 開頭（唔係就調位）。</p>
            <p className="mb-2"><b style={{ color: COL.gold }}>P2</b>：Adjugate。2→3→1→2 或 1→2→3→1 入數，每批 output = 「唔喺場那行」對應的直行；A⁻¹ = adj ÷ det（手寫）。</p>
            <p className="mb-2"><b style={{ color: COL.gold }}>三件武器</b>：coefficient 有次方 → 代 1000；淨係 RHS → 分 run 著燈；單一格 linear → i。</p>
            <p className="mb-2"><b style={{ color: COL.gold }}>鍵盤</b>：SHIFT／ALPHA 一撳一用，同真機一樣；RCL 之後撳有紅字嗰粒直接讀值，SHIFT RCL＝STO 存值；SHIFT EXE＝Re⇔Im；SHIFT Ans＝DRG▸；ab/c 喺答案上撳可以 分數↔小數，°′″ 可以轉 度分秒。</p>
            <p><b style={{ color: COL.gold }}>試機</b>：P1→1→ 1,−1,1,2,1000,3,1,3,1000 → 1000994 → 解碼 = a²+a−6。</p>
          </div>
        </details>

        <div className="mt-3 px-1 text-[11px] leading-5" style={{ color: '#6E7480' }}>
          已做：COMP／CMPLX／SD／REG（程式都用得：DT、FreqOn、Σx Σy Σx² Σy² Σxy maxX maxY minX minY n）、7記憶+Ans、程式全套（?→ ◢ Lbl/Goto ⇒連鎖 While If For Break、= ≠ &gt; ≥ &lt; ≤）、分數 a b/c 同 d/c、x⁻¹ x² x³ √ ³√ ˣ√ ^ x!、nPr nCr、sin/cos/tan 連反連 hyp、ln log（可自訂底）10ˣ eˣ e π、EXP、%、°′″、Pol/Rec（結果存 X、Y）、Rnd Ran#、Fix/Sci/Norm、Deg/Rad/Gra、40 科學常數、Re⇔Im、WebCal 匯入清潔器、byte 估算。未做：BASE-N、REG 回歸系數（a b r x̂ ŷ）、FMLA 內置程式庫、ENG 顯示。本站非官方，與 CASIO 及香港考評局無關；程式規格及 C1 行列式程式參考 <a href="https://webcal.freetzi.com" target="_blank" rel="noreferrer" style={{ color: COL.gold }}>WebCal 計數機網站</a>，原站文章內容冇複製。程式閂咗個頁會清零，自己留底 code；byte 係估算，考前上真機驗。</div>
      </div>
    </div>
  );
}

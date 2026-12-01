// Last build step (clean source build, version 1.6.0): content rules (no tutorial-centre names, no ads, no notes about anyone's own calculator or version history),
// every program page links to the simulator twice, and the exam timer is in place and linked from the home page.
// No backslashes in this file (safe to upload through the MCP layer).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dir = process.argv[2] || 'dist';
const sha = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const TIMER = sha('timer/index.html');
const PINS = {
  'home/app.js': '269f93e8b18717806a17f5b2853b62c50f394b3b',
  'home/engine.js': '7b2867cba9f534a32f597926f77a9829f9fec0fa',
  'home/index.html': '0163a708117422a4e2612324d20c8f42a7cc2dbb',
  'poly/index.html': 'bbe144730aa230305650861068ea22087d3d69d0',
  'poly/app.js': '97d4414710392d20c9beb8161741a98305f4b603',
  'locus/index.html': 'd6b94516bb286a877c646a113c00d997dba23b07',
  'elim/index.html': 'd720bbe5c29c7055eec422ceb9d0450928b4268a',
  'simul/index.html': 'cde53052ccd46ddc44e6bb083e8015719394b3ef',
  'tri/index.html': '2237dcafc03c7304c50527249502ebcfb1ea41e3',
  'tangent/index.html': 'a094ea8ab7efcc5291231e4f9ab969158121de81',
  'circle3/index.html': 'c73949959c13d031032032560210c4d82808e226',
  'ptline/index.html': '429416380e899f5a92231f6dd6ca50c172e41816',
  'sss/index.html': '6da4bfa884ab9f87f9262375e0512bae310d03ae',
  'seq/index.html': '0fced8fc3ee3de881f3749b1627f551ad66687fc',
  'timer/index.html': '0d870b472f14807e28f91157485c363ef3e933ab',
};
for (const [f, want] of Object.entries(PINS)) if (sha(f) !== want) throw new Error(f + ' sha1 differs from the tested file');
const bad = [];
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])); }
const all = walk(dir);
for (const f of all) if (/ads[.]txt$|ads-init[.]js$/.test(f)) bad.push(f + ' should be gone');
const files = all.filter((f) => /[.](js|html|txt)$/.test(f));
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/超研|溫習用|一齊設計|webcal|copySim|匯入程式|adsbygoogle|googlesyndication|ca-pub-/gi)) bad.push(f + ': ' + JSON.stringify(t.slice(Math.max(0, m.index - 40), m.index + 40)));
}
// Public-site content rules: no notes about the author's own calculator, memory left, or version history. Numbers 609 and 674 are banned only as whole numbers (not inside other numbers such as physical constants).
const NOTES = /(?<![0-9.])(609|674)(?![0-9])|剩 71 步|剩 6 步|未喺真機試過|話畀我哋知|話我哋知|舊程式|合併做一個/g;
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(NOTES)) bad.push(f + ': internal note ' + JSON.stringify(t.slice(Math.max(0, m.index - 30), m.index + 30)));
}
for (const page of ['locus', 'elim', 'poly', 'simul', 'tri', 'tangent', 'circle3', 'ptline', 'sss', 'seq']) {
  const t = fs.readFileSync(path.join(dir, page, 'index.html'), 'utf8');
  if ((t.match(/data-sim>/g) || []).length !== 2) bad.push(page + ': simulator links missing');
}
for (const need of ['index.html', 'app.js', 'engine.js', 'timer/index.html']) if (!fs.existsSync(path.join(dir, need))) bad.push(need + ' missing from dist');
if (fs.existsSync(path.join(dir, 'timer/index.html')) && sha(path.join(dir, 'timer/index.html')) !== TIMER) bad.push('dist/timer/index.html differs from timer/index.html');
if (!fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('href="/timer/"')) bad.push('home page has no link to /timer/');
if (bad.length) { console.log(bad.join(String.fromCharCode(10))); throw new Error(bad.length + ' problem(s)'); }
console.log('check7 ok:', files.length, 'files, no ads, timer in place');

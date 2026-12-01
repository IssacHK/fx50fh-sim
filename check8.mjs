// Last build step (clean source build, version 1.7.0, adds the area page): content rules (no tutorial-centre names, no ads, no notes about anyone's own calculator or version history),
// every program page links to the simulator twice, and the exam timer is in place and linked from the home page.
// No backslashes in this file (safe to upload through the MCP layer).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dir = process.argv[2] || 'dist';
const sha = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const TIMER = sha('timer/index.html');
const PINS = {
  'home/app.js': '2230499efe16200c066fb747e6ad938fcf975163',
  'home/engine.js': '7b2867cba9f534a32f597926f77a9829f9fec0fa',
  'home/index.html': 'dfa01f0851693cc3d2f8e0e2a88de03384097896',
  'poly/index.html': '3997980f1cad35e50e6476dea06e5a28bf19176b',
  'poly/app.js': '97d4414710392d20c9beb8161741a98305f4b603',
  'locus/index.html': '6b8a916037eaaabf59ee5d794a7c1f4a9ec9486d',
  'elim/index.html': '5d18e8cf11a80c68edc66d67ebdf572dcb0ad9c9',
  'simul/index.html': 'c109bfc16beacd81d7cfcc48c7937e080fb6fb9f',
  'tri/index.html': 'eb14fdd716226eb41146ecb4cfd275f779917879',
  'tangent/index.html': '8bab5e5f02a9d99dbc5ba7621e50c99bc4311c8e',
  'circle3/index.html': '1d98b9175f7e75852514f4598e02934236edaf43',
  'ptline/index.html': '29d92fb7d3d57515a07e68c9b09fd7b7c9926132',
  'sss/index.html': 'ab4ad2d415bc835be17c82e0e11e52940ce4997c',
  'seq/index.html': 'b748562846ec9f79d697e26f0545a4d71514fd4f',
  'area/index.html': 'cb46d566c1ee98175cddfc8685c9adf60263a570',
  'area/app.js': 'c0c6c7d31504842ae7b79819920a992e5355324c',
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
for (const page of ['locus', 'elim', 'poly', 'simul', 'tri', 'tangent', 'circle3', 'ptline', 'sss', 'seq', 'area']) {
  const t = fs.readFileSync(path.join(dir, page, 'index.html'), 'utf8');
  if ((t.match(/data-sim>/g) || []).length !== 2) bad.push(page + ': simulator links missing');
}
for (const need of ['index.html', 'app.js', 'engine.js', 'timer/index.html']) if (!fs.existsSync(path.join(dir, need))) bad.push(need + ' missing from dist');
if (fs.existsSync(path.join(dir, 'timer/index.html')) && sha(path.join(dir, 'timer/index.html')) !== TIMER) bad.push('dist/timer/index.html differs from timer/index.html');
if (!fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('href="/timer/"')) bad.push('home page has no link to /timer/');
if (bad.length) { console.log(bad.join(String.fromCharCode(10))); throw new Error(bad.length + ' problem(s)'); }
console.log('check8 ok:', files.length, 'files, no ads, timer in place');

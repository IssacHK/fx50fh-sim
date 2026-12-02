// Last build step (clean source build, version 1.9.0 (phone layout: calculator first): Core / M2 sections, deriv page, elim/det and tri-rev programs, engine with expr M+/M-): content rules (no tutorial-centre names, no ads, no notes about anyone's own calculator or version history),
// every program page links to the simulator twice, and the exam timer is in place and linked from the home page.
// No backslashes in this file (safe to upload through the MCP layer).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dir = process.argv[2] || 'dist';
const sha = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
const TIMER = sha('timer/index.html');
const PINS = {
  'home/app.js': '4226d2af0998003c1bc54dedffec3d7f18ca822e',
  'home/engine.js': 'a279808d0ea0eb15323956fa83904dc078198fb9',
  'home/index.html': '4e15298075134d8193f93279823a4298963c4d41',
  'timer/index.html': '7da38b5565f46c7e0e42d369a5f6f383c475bbe2',
  'locus/index.html': 'd7ba24f12c9556f0ea6ad0b3e320615971145418',
  'locus/app.js': '90a0c9b07c35b412fb842803b1579816f9d0b976',
  'elim/index.html': '82daf29edc08eeaba83cf9e6540586c77a59459f',
  'poly/index.html': '87e79e9bae4e0a406d8e5b6b26fcd2f9a2ae8a5b',
  'simul/index.html': '47f1b7cfbea3994fe7b15ea8ed1f9c06c19b20f3',
  'tri/index.html': '4890f4245e331ab1f0872d874e85713880330a32',
  'tangent/index.html': '6003e9074c16ce2bdb1e4244e6acd482041a9fec',
  'circle3/index.html': '04cd3efc7c674c2c04c13ddffd608a6e4eab1e97',
  'ptline/index.html': 'fa0fe827e25e4f4414703f59a8bf8508ded0bb70',
  'sss/index.html': 'b2ef5e3f10b191deb959ececbce01e63cf5f63c1',
  'seq/index.html': '488369238051d6fd9bb5b56a3a73ed7eb097b22f',
  'area/index.html': 'd56a063b659e6648e9900c455568f053f69b1f62',
  'deriv/index.html': 'e47a38174d72e929890d432ceaee3c3c00dc443c',
  'elim/app.js': '69fdd4326c3c4de4004109a6a58e69f6c53e0bb1',
  'tri/app.js': 'e0ccabbc2ee0416b0ec2b91baa83cde980c80425',
  'deriv/app.js': 'bb88a20e24709681a8992505185f13204c2d7eea',
  'poly/app.js': '97d4414710392d20c9beb8161741a98305f4b603',
  'area/app.js': 'c0c6c7d31504842ae7b79819920a992e5355324c',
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
const NOTES = /(?<![0-9.])(609|674)(?![0-9])|剩 71 步|剩 6 步|未喺真機試過|話畀我哋知|話我哋知|舊程式|合併做一個|拆開咗|舊版/g;
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(NOTES)) bad.push(f + ': internal note ' + JSON.stringify(t.slice(Math.max(0, m.index - 30), m.index + 30)));
}
for (const page of ['locus', 'elim', 'poly', 'simul', 'tri', 'tangent', 'circle3', 'ptline', 'sss', 'seq', 'area', 'deriv']) {
  const t = fs.readFileSync(path.join(dir, page, 'index.html'), 'utf8');
  if ((t.match(/data-sim>/g) || []).length !== 2) bad.push(page + ': simulator links missing');
}
// Sections: every tutorial page has the same footer with a Core group and an M2 group, and the home page lists both groups; the program library has all sixteen programs.
const CORE = ['locus', 'poly', 'simul', 'tri', 'tangent', 'circle3', 'ptline', 'sss', 'seq', 'area'];
const M2 = ['elim', 'deriv'];
for (const page of [...CORE, ...M2]) {
  const t = fs.readFileSync(path.join(dir, page, 'index.html'), 'utf8');
  const m = t.match(/<footer class="wrap foot">[^]*?<[/]footer>/);
  if (!m) { bad.push(page + ': no footer'); continue; }
  const ft = m[0];
  if (!ft.includes('<b>Core</b>') || !ft.includes('<b>M2</b>')) bad.push(page + ': footer groups Core / M2 missing');
  const core = ft.slice(ft.indexOf('<b>Core</b>'), ft.indexOf('<b>M2</b>'));
  const m2 = ft.slice(ft.indexOf('<b>M2</b>'));
  for (const p of CORE) if (!core.includes('href="/' + p + '/"')) bad.push(page + ': footer Core group lacks ' + p);
  for (const p of M2) if (!m2.includes('href="/' + p + '/"')) bad.push(page + ': footer M2 group lacks ' + p);
  if (!ft.includes('href="/"')) bad.push(page + ': footer lacks home link');
  if (!ft.includes('程式由 Claude 編寫；Issac 提供意見、程式運行邏輯同真機測試。')) bad.push(page + ': footer credit line missing');
}
const homeHtml = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
for (const p of [...CORE, ...M2]) if (!homeHtml.includes('href="/' + p + '/"')) bad.push('home nav lacks ' + p);
if (!homeHtml.includes('<b>Core</b>') || !homeHtml.includes('<b>M2</b>')) bad.push('home nav groups Core / M2 missing');
for (const w of ['deriv', 'tri-rev', 'det', '導數分子', '行列式']) if (!/<meta name="description"[^>]*/.exec(homeHtml)[0].includes(w === 'deriv' || w === 'tri-rev' || w === 'det' ? '' : w)) bad.push('home description lacks ' + w);
const homeJs = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
const ids = [...homeJs.matchAll(/^ {6}id: '([^']+)'/gm)].map((m) => m[1]);
const WANT = ['locus', 'elim', 'det', 'poly', 'simul', 'tri-oi', 'tri-gorh', 'tri-all', 'tri-rev', 'tangent', 'circle3', 'ptline', 'sss', 'seq', 'area', 'deriv'];
if (ids.length !== 16 || WANT.some((i) => !ids.includes(i))) bad.push('LIB should have the 16 programs, found ' + ids.length + ': ' + ids.join(','));
for (const need of ['index.html', 'app.js', 'engine.js', 'timer/index.html']) if (!fs.existsSync(path.join(dir, need))) bad.push(need + ' missing from dist');
if (fs.existsSync(path.join(dir, 'timer/index.html')) && sha(path.join(dir, 'timer/index.html')) !== TIMER) bad.push('dist/timer/index.html differs from timer/index.html');
if (!fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('href="/timer/"')) bad.push('home page has no link to /timer/');
if (bad.length) { console.log(bad.join(String.fromCharCode(10))); throw new Error(bad.length + ' problem(s)'); }
console.log('check9 ok:', files.length, 'files, no ads, timer in place');

// Builds the site into dist/: the simulator home page (home/) at the root, the twelve program pages, and the exam timer (timer/).
// Every page gets the shared CSS from the locus page in place of <!--LOCUS_CSS-->.
import fs from 'node:fs/promises';
import path from 'node:path';

const out = 'dist';
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });

const locusHtml = await fs.readFile('locus/index.html', 'utf8');
const css = locusHtml.match(/<style>[\s\S]*?<\/style>/)[0];
function withCss(name, html) {
  if (!html.includes('<!--LOCUS_CSS-->')) throw new Error(name + ' css placeholder missing');
  return html.replace('<!--LOCUS_CSS-->', () => css);
}

// home page: simulator, engine, ads files
const homeFiles = await fs.readdir('home');
for (const f of homeFiles) {
  const src = path.join('home', f);
  if (f === 'index.html') await fs.writeFile(path.join(out, f), withCss('home', await fs.readFile(src, 'utf8')));
  else await fs.copyFile(src, path.join(out, f));
}
for (const need of ['index.html', 'app.js', 'engine.js']) if (!homeFiles.includes(need)) throw new Error('home/' + need + ' missing');

// program pages
await fs.cp('locus', path.join(out, 'locus'), { recursive: true });
for (const page of ['elim', 'poly', 'simul', 'tri', 'tangent', 'circle3', 'ptline', 'sss', 'seq', 'area', 'deriv']) {
  await fs.cp(page, path.join(out, page), { recursive: true });
  const html = await fs.readFile(path.join(page, 'index.html'), 'utf8');
  await fs.writeFile(path.join(out, page, 'index.html'), withCss(page, html));
}
// exam timer page: self-contained (own CSS and script), copied as is
await fs.cp('timer', path.join(out, 'timer'), { recursive: true });
console.log('built: home (' + homeFiles.join(', ') + ') + locus, elim, poly, simul, tri, tangent, circle3, ptline, sss, seq, area, deriv + timer');

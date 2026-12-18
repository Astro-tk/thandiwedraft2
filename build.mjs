// Builds the static site: src/pages/*.html + src/partials -> site/*.html
// Usage: node build.mjs            (one build)
//        node build.mjs --watch    (rebuild when src changes)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const out = path.join(root, 'site');
const read = (p) => fs.readFileSync(path.join(src, p), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function build() {
  const head = read('partials/head.html');
  const header = read('partials/header.html');
  const footer = read('partials/footer.html');
  const pages = fs.readdirSync(path.join(src, 'pages')).filter((f) => f.endsWith('.html'));
  for (const file of pages) {
    const raw = read(`pages/${file}`);
    const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
    if (!m) throw new Error(`${file}: missing <!--meta ... --> block`);
    const meta = Object.fromEntries(m[1].trim().split('\n').map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
    const body = raw.slice(m[0].length);
    const nav = header.replace(new RegExp(`data-nav="${meta.nav}"`, 'g'), `data-nav="${meta.nav}" aria-current="page"`);
    const html = head.replace(/\{\{title\}\}/g, esc(meta.title)).replace(/\{\{description\}\}/g, esc(meta.description))
      + nav + '<main id="main">\n' + body.trim() + '\n</main>\n' + footer;
    fs.writeFileSync(path.join(out, file), html);
  }
  console.log(`built ${pages.length} pages -> site/`);
}

build();
if (process.argv.includes('--watch')) {
  let t;
  fs.watch(src, { recursive: true }, () => { clearTimeout(t); t = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 80); });
  console.log('watching src/ for changes');
}

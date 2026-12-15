// Bundles the whole show into ONE file: organ-farmer.html
// (Three.js still loads from the unpkg CDN; every photo in assets/photos/ is embedded, so the file works on its own).
// Usage: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
for (const [entry, page, out] of [['js/world/main.js', 'index.html', 'organ-farmer.html'], ['js/main.js', 'classic.html', 'organ-farmer-classic.html'], ['js/deck.js', 'deck.html', 'organ-farmer-deck.html']]) {
const result = await build({
  entryPoints: [root + entry],
  bundle: true, format: 'esm', write: false, minify: false,
  external: ['three', 'three/addons/*'],
  legalComments: 'none',
});
const js = result.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = readFileSync(root + 'css/style.css', 'utf8');
let html = readFileSync(root + page, 'utf8');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}\n</style>`);
html = html.replace(`<script type="module" src="${entry}"></script>`, () => `<script type="module">\n${js}\n</script>`);
html = html.replace(`<script src="${entry}"></script>`, () => `<script type="module">\n${js}\n</script>`);
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const photos = {};
for (const f of readdirSync(root + 'assets/photos')) {
  const ext = f.split('.').pop().toLowerCase();
  if (MIME[ext]) photos[f] = `data:${MIME[ext]};base64,` + readFileSync(root + 'assets/photos/' + f).toString('base64');
}
html = html.replace('<script type="module">', () => `<script>window.__PHOTOS = ${JSON.stringify(photos)};</script>\n<script type="module">`);
console.log('embedded photos:', Object.keys(photos).join(', ') || '(none)');
writeFileSync(root + out, html);
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
}

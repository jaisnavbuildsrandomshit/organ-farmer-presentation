// Bundles the whole show into ONE file: organ-farmer.html
// (Three.js still loads from the unpkg CDN; every photo in assets/photos/ is embedded, so the file works on its own).
// Usage: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const result = await build({
  entryPoints: [root + 'js/main.js'],
  bundle: true, format: 'esm', write: false, minify: false,
  external: ['three', 'three/addons/*'],
  legalComments: 'none',
});
const js = result.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = readFileSync(root + 'css/style.css', 'utf8');
let html = readFileSync(root + 'index.html', 'utf8');
html = html.replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}\n</style>`);
html = html.replace('<script type="module" src="js/main.js"></script>', () => `<script type="module">\n${js}\n</script>`);
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const photos = {};
for (const f of readdirSync(root + 'assets/photos')) {
  const ext = f.split('.').pop().toLowerCase();
  if (MIME[ext]) photos[f] = `data:${MIME[ext]};base64,` + readFileSync(root + 'assets/photos/' + f).toString('base64');
}
html = html.replace('<script type="module">', () => `<script>window.__PHOTOS = ${JSON.stringify(photos)};</script>\n<script type="module">`);
console.log('embedded photos:', Object.keys(photos).join(', ') || '(none)');
writeFileSync(root + 'organ-farmer.html', html);
console.log('wrote organ-farmer.html', (html.length / 1024).toFixed(0) + ' KB');

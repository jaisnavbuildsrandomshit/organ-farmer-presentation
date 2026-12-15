// Bundles the whole show into ONE file: organ-farmer.html
// (Three.js still loads from the unpkg CDN; photos still load from assets/photos/).
// Usage: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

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
writeFileSync(root + 'organ-farmer.html', html);
console.log('wrote organ-farmer.html', (html.length / 1024).toFixed(0) + ' KB');

// Construye index.html a partir de src/index.src.html para que funcione en cualquier celular:
//  - convierte el JavaScript moderno a ES5 (Babel) y lo minimiza (Terser)
//  - agrega los complementos que les faltan a los navegadores viejos (Promise, fetch, async/await, etc.)
//  - agrega respaldos de CSS para propiedades nuevas (clamp, min, max, conic-gradient, texto dorado, vidrio)
// Uso:  node tools/build.js   (desde la carpeta del repositorio, con /tmp/bb/node_modules instalado o NODE_PATH)
const fs = require('fs');
const path = require('path');
const NM = process.env.BUILD_NM || '/tmp/bb/node_modules';
const req = m => require(path.join(NM, m));
const babel = req('@babel/core');
const terser = req('terser');

const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'src/index.src.html'), 'utf8');

/* ---------- CSS ---------- */
html = html.replace(/<style>([\s\S]*?)<\/style>/, (m, css) => {
  // respaldo antes de cada declaración con clamp(), min() o max()
  css = css.replace(/([{;])\s*([a-z-]+)\s*:\s*([^;{}]*\b(?:clamp|min|max)\([^;{}]*)(?=[;}])/g, (all, pre, prop, val) => {
    let fb = val;
    for (let i = 0; i < 5; i++) {
      fb = fb.replace(/clamp\(\s*([^,()]+(?:\([^()]*\))?)\s*,[^()]*?(?:\([^()]*\))?[^()]*?,[^()]*?(?:\([^()]*\))?[^()]*?\)/g, '$1')
             .replace(/(?:min|max)\(\s*([^,()]+(?:\([^()]*\))?)\s*,[^()]*(?:\([^()]*\)[^()]*)*\)/g, '$1');
    }
    if (/\b(clamp|min|max)\(|env\(/.test(fb)) fb = fb.replace(/env\([^)]*\)/g, '0px');
    if (/\b(clamp|min|max)\(/.test(fb)) return all;
    return `${pre}${prop}:${fb};${prop}:${val}`;
  });
  // anillo dorado y contador sin conic-gradient
  css = css.replace('.pw .rim{', '.pw .rim{background:linear-gradient(135deg,#ffe9a3,#c9972e 45%,#7a5a14);');
  css = css.replace('.count .ring{', '.count .ring{background:rgba(255,207,74,.35);');
  // texto dorado: color sólido por defecto, degradado solo si el navegador lo soporta
  css = css.replace(/\.goldtext\{[^}]*\}/, m2 => {
    const inner = m2.slice(10, -1);
    return `.goldtext{color:#ffcf4a;text-shadow:0 2px 0 #b8860b,0 4px 0 #8a5a08,0 8px 14px rgba(0,0,0,.5)}
@supports ((-webkit-background-clip:text) or (background-clip:text)){.goldtext{text-shadow:none;${inner}}}`;
  });
  // vidrio: fondo más sólido si no hay desenfoque
  css += `
@supports not ((-webkit-backdrop-filter:blur(1px)) or (backdrop-filter:blur(1px))){.glass{background:rgba(10,52,40,.92)}.sheet{background:rgba(2,14,10,.88)}.hero .kick{background:rgba(40,60,30,.9)}}
`;
  return `<style>${css}</style>`;
});

/* ---------- JavaScript ---------- */
const scripts = [];
html = html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
  const out = babel.transformSync(code, {
    babelrc: false, configFile: false, sourceType: 'script', compact: false,
    presets: [[path.join(NM, '@babel/preset-env'), { targets: 'android >= 4.4, ios >= 9, chrome >= 40, safari >= 9, samsung >= 4, ie >= 11', modules: false, loose: true }]]
  }).code;
  scripts.push(out);
  return `<script>__S${scripts.length - 1}__</script>`;
});

(async () => {
  for (let i = 0; i < scripts.length; i++) {
    const r = await terser.minify(scripts[i], { ecma: 5, compress: { passes: 2 }, mangle: true, format: { ascii_only: false } });
    html = html.replace(`__S${i}__`, () => r.code.replace(/<\/script/gi, '<\\/script'));
  }
  // complementos para navegadores viejos (van primero)
  const parts = [
    path.join(root, 'tools/mini-polyfills.js'),
    path.join(NM, 'promise-polyfill/dist/polyfill.min.js'),
    path.join(NM, 'whatwg-fetch/dist/fetch.umd.js'),
    path.join(NM, 'regenerator-runtime/runtime.js')
  ];
  let polyMin = '';
  for (const f of parts) {
    const code = (await terser.minify(fs.readFileSync(f, 'utf8'), { ecma: 5, compress: true, mangle: true })).code;
    polyMin += 'try{' + code + '}catch(e){}\n';
  }
  html = html.replace('<script>', `<script>${polyMin}</script>\n<script>`);
  fs.writeFileSync(path.join(root, 'index.html'), html);
  console.log('index.html listo:', html.length, 'bytes');
})();

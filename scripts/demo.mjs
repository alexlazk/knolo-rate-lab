import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, editions } from './runtime.mjs';
import { load } from './load.mjs';

const read = (relative) => readFileSync(join(root, relative), 'utf8');
const data = { license: read('NOTICE') + '\n' + read('LICENSE'), editions: {} };
for (const key of editions) {
  const dst = (data.editions[key] = {});
  for (const lang of ['en', 'es']) {
    const { image, pin, receiptFile, output } = load(key, lang);
    dst.v5 = image.toString('base64');
    dst.pin = pin;
    dst[lang] = { receipt: readFileSync(receiptFile, 'utf8'), output };
  }
}
const result = await build({
  entryPoints: [join(root, 'web/client.mjs')],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  write: false,
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
  define: { LAB_DATA: JSON.stringify(data) },
});
const code = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = read('web/frame.html')
  .replace('/* STYLES */', () => read('web/lab.css'))
  .replace('/* CLIENT */', () => code);
for (const lang of ['en', 'es']) {
  const file = lang === 'en' ? 'rate-lab.html' : 'rate-lab-es.html';
  writeFileSync(join(root, file), html.replace('<html lang="en">', '<html lang="' + lang + '">'));
  console.log('Built ' + file);
}

if (process.argv[2] === '--package') {
  writeFileSync(join(root, 'demo', 'Rate-Lab.html'), html);
  await import('./preview.mjs');
}

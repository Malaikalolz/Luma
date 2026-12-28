import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const out = await build({ entryPoints: ['src/ui.ts'], bundle: true, minify: true, format: 'iife', write: false });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const head = 'data:image/png;base64,' + readFileSync('src/head.png').toString('base64');
const html = readFileSync('src/page.html', 'utf8')
  .replaceAll('__HEAD_IMG__', () => head)
  .replace('__APP_CODE__', () => js);

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);

/** Gzipped ENTRY bundle budget; requires npm run build (Vite manifest). */
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const file = new URL('./dist/.vite/manifest.json', root);
if (!existsSync(file)) {
  console.error('Manifest Vite absent. Exécuter npm run build avant npm run perf:bundle.');
  process.exit(2);
}
const manifest = JSON.parse(readFileSync(file, 'utf8'));
const entry = Object.values(manifest).find((value) => value.isEntry && value.file?.endsWith('.js'));
if (!entry) {
  console.error('Aucune entrée JS trouvée dans le manifest Vite.');
  process.exit(2);
}
const gzipKB = (name) => gzipSync(readFileSync(new URL(`./dist/${name}`, root))).byteLength / 1024;
const entrySize = gzipKB(entry.file);
const css = [...new Set(entry.css || [])];
const cssSize = css.reduce((total, name) => total + gzipKB(name), 0);
const assets = Object.values(manifest).filter((item) => item.file?.endsWith('.js'));
console.log(`Entrée JS : ${entry.file} — ${entrySize.toFixed(1)} KiB gzip`);
console.log(`CSS de l'entrée : ${cssSize.toFixed(1)} KiB gzip`);
console.log(`Modules JS répertoriés : ${assets.length}`);
// These budgets are starter guardrails, not evidence of Core Web Vitals scores.
const jsBudget = 200;
const cssBudget = 90;
if (entrySize > jsBudget || cssSize > cssBudget) {
  console.error(`Budget dépassé : JS ≤ ${jsBudget} KiB, CSS ≤ ${cssBudget} KiB (gzip).`);
  process.exit(1);
}
console.log('Budget du chargement initial respecté.');

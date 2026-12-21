// Traduction anglais → français 100 % locale (moteur Bergamot de Mozilla, modèle Firefox Translations en→fr).
// Tourne dans le processus principal (Node) : aucun accès réseau.
import { BatchTranslator, TranslatorBacking } from './bergamot/translator.js';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = join(dirname(fileURLToPath(import.meta.url)), 'model');
const FILES = { model: 'model.enfr.intgemm.alphas.bin', lex: 'lex.50.50.enfr.s2t.bin', vocab: 'vocab.enfr.spm' };
class LocalBacking extends TranslatorBacking {
  async loadModelRegistery() { return [{ from: 'en', to: 'fr', files: Object.fromEntries(Object.entries(FILES).map(([k, n]) => [k, { name: n, size: 0, expectedSha256Hash: null }])) }]; }
  async fetch(name) { const b = await readFile(join(DIR, name)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
}
let T = null;
export function translator() { if (!T) T = new BatchTranslator({ workers: 1, batchSize: 16, pivotLanguage: null, cacheSize: 2000 }, new LocalBacking({ pivotLanguage: null, downloadTimeout: 0 })); return T; }
export async function translate(text, html = false) { const r = await translator().translate({ from: 'en', to: 'fr', text, html }); return r.target.text; }
export function stop() { if (T) { T.delete(); T = null; } }

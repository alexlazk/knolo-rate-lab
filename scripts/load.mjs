import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { root, json, editions } from './runtime.mjs';
import { inspect } from '../lib/evidence.mjs';

export function load(key, lang) {
  assert(editions.includes(key) && ['en', 'es'].includes(lang), 'Unknown edition or language');
  const folder = join(root, 'evidence', key);
  const imageFile = join(folder, 'courses.v5');
  const receiptFile = join(folder, lang + '.receipt.json');
  const image = readFileSync(imageFile);
  const bundle = json(receiptFile);
  const pin = json(join(folder, 'pin.json'));
  const output = json(join(folder, lang + '.output.json'));
  const evidence = inspect(image, bundle, pin);
  assert.deepEqual(evidence.report, output.verify);
  assert.equal(
    output.cite.bundleSha256,
    'sha256-' + createHash('sha256').update(readFileSync(receiptFile)).digest('hex'),
  );
  assert.deepEqual(output.cite.pack, bundle.pack);
  assert.equal(bundle.receipt.query, lang === 'en' ? 'RateLab completion' : 'RateLab finalización');
  assert.equal(evidence.report.redactedCaller, true);
  for (const [block, path] of [
    [evidence.ledger, join(key, 'ledger.md')],
    [evidence.method, 'method.md'],
  ]) {
    const source = readFileSync(join(root, 'source', path), 'utf8').trim();
    const body = block.text.slice(block.text.indexOf('\n\n') + 2);
    assert.equal(body, source, 'Source disagrees with retrieved block: ' + path);
  }
  assert(evidence.ledger.text.includes('Fuente: faro-' + key + '.'));
  return { evidence, imageFile, receiptFile, image, bundle, pin, output };
}

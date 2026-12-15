import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { root, editions, sandbox, build, query, attest, json, save } from './runtime.mjs';

const exportTo = process.argv[2];
if (exportTo) {
  if (process.argv.length !== 3) throw new Error('Usage: npm run replay -- <new directory>');
  mkdirSync(resolve(exportTo)); // Refuse to overwrite any existing evidence.
}
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
for (const key of editions)
  await sandbox(async (ctx) => {
    const { mount, pack, pin, sources } = build(ctx, key);
    const folder = join(exportTo ? resolve(exportTo) : join(root, 'evidence'), key);
    if (exportTo) {
      mkdirSync(folder);
      copyFileSync(pack, join(folder, 'courses.v5'));
      save(join(folder, 'pin.json'), pin);
    } else {
      assert.deepEqual(pin, json(join(folder, 'pin.json')));
      assert.deepEqual(readFileSync(pack), readFileSync(join(folder, 'courses.v5')));
    }
    let reference;
    for (const [lang, term] of [
      ['en', 'RateLab completion'],
      ['es', 'RateLab finalización'],
    ]) {
      const { receiptId, objects } = await query(ctx, mount, term, pin.stateRoot);
      for (const text of Object.values(sources)) {
        assert([...objects.values()].some((body) => body.endsWith('\n\n' + text)));
      }
      const bundle = join(ctx.dir, lang + '.json');
      ctx.run(
        'cli',
        'receipt',
        'export',
        receiptId,
        '--config',
        mount,
        '--out',
        bundle,
        '--redact',
      );
      const output = attest(ctx, pack, bundle);
      assert.equal(output.verify.decision, 'allow');
      assert.equal(output.cite.bundleSha256, 'sha256-' + digest(bundle));
      const saved = join(folder, lang + '.receipt.json');
      const { queryResult } = json(bundle).receipt;
      const ids = queryResult.hits.map((h) => h.objectId).sort();
      assert.deepEqual(ids, [...objects.keys()].sort());
      if (reference) assert.deepEqual(ids, reference, 'Languages must retrieve the same evidence');
      reference = ids;
      if (exportTo) {
        copyFileSync(bundle, saved);
        save(join(folder, lang + '.output.json'), output);
      } else {
        // Replaying creates new receipt IDs and timestamps. Compare the commitments.
        const previous = json(saved).receipt.queryResult;
        for (const field of ['stateRoot', 'planRoot', 'resultRoot', 'hits'])
          assert.deepEqual(queryResult[field], previous[field], field);
      }
      console.log(
        [key, lang, receiptId, output.verify.integrity, output.verify.decision, pin.sha256].join(
          '  ',
        ),
      );
    }
  });

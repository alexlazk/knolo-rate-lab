import assert from 'node:assert/strict';
import { editions, attest, sandbox } from './runtime.mjs';
import { load } from './load.mjs';
import { answer } from '../lib/claim.mjs';

await sandbox(async (ctx) => {
  for (const edition of editions) {
    let prior;
    for (const lang of ['en', 'es']) {
      const { imageFile, receiptFile, output, evidence } = load(edition, lang);
      const checked = attest(ctx, imageFile, receiptFile);
      assert.deepEqual(checked, output);
      if (prior) {
        assert.deepEqual(evidence.summary, prior.summary);
        assert.equal(evidence.ledger.id, prior.ledger.id);
        assert.equal(evidence.method.id, prior.method.id);
      }
      prior = evidence;
      const { deltasPP: d } = evidence.summary;
      console.log(
        [
          edition,
          lang,
          checked.verify.integrity,
          answer(evidence.summary),
          'raw=' + d.raw + 'pp',
          'fixed=' + (d.fixed === null ? 'unknown' : d.fixed + 'pp'),
          checked.cite.bundleSha256,
        ].join('  '),
      );
    }
  }
});

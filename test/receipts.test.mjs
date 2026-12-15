import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../scripts/load.mjs';
import { inspect } from '../lib/evidence.mjs';
import { answer, grade } from '../lib/claim.mjs';
import { compare, record } from '../lib/rates.mjs';
import { json, root } from '../scripts/runtime.mjs';
import { join } from 'node:path';

const cases = [
  ['first', 'reversal', 'yes', '5', '10', '6', '-21'],
  ['revised', 'same', 'no', '-10', '-5/2', '-17/2', '-13/2'],
  ['totals', 'unknown', 'unknown', null, null, null, null],
];

for (const [key, verdict, response, intro, studio, fixed, residual] of cases) {
  test(key + ': the two language queries give the same objects and answer', () => {
    const en = load(key, 'en'),
      es = load(key, 'es');
    assert.notEqual(en.bundle.receipt.queryResult.planRoot, es.bundle.receipt.queryResult.planRoot);
    for (const kind of ['ledger', 'method'])
      assert.equal(en.evidence[kind].id, es.evidence[kind].id);
    for (const { evidence } of [en, es]) {
      assert.deepEqual(evidence.summary, {
        verdict,
        deltasPP: { raw: '-15', intro, studio, fixed, residual },
        referenceIntroShare: key === 'totals' ? null : '4/5',
      });
      assert.equal(answer(evidence.summary), response);
      const claim = {
        receiptId: evidence.report.receiptId,
        stateRoot: evidence.report.stateRoot,
        answer: response,
        adjustedPP: fixed,
      };
      assert(grade(evidence, claim).ok);
      assert(!grade(evidence, { ...claim, adjustedPP: fixed === '6' ? '0' : '6' }).ok);
    }
  });
}

test('all six mismatched evidence pairs are rejected, even with identical totals', () => {
  for (const [left] of cases)
    for (const [right] of cases) {
      if (left === right) continue;
      const a = load(left, 'en'),
        b = load(right, 'en');
      assert.throws(() => inspect(a.image, b.bundle, b.pin));
      assert.throws(() => inspect(a.image, a.bundle, b.pin), /different edition/);
    }
});

test('a change to one byte invalidates the proof', () => {
  const { image, bundle, pin } = load('first', 'es');
  const copy = Uint8Array.from(image);
  copy[copy.length >> 1] ^= 1;
  assert.throws(() => inspect(copy, bundle, pin));
});

test('a substituted query hit fails replay', () => {
  const { image, bundle, pin } = load('first', 'en');
  bundle.receipt.queryResult.hits[0].objectId = load('revised', 'en').evidence.ledger.id;
  assert.throws(() => inspect(image, bundle, pin));
});

test('same real receipt, two conflicting answers, one passes', () => {
  const { evidence } = load('first', 'en');
  const fixture = (f) => json(join(root, 'claims', f + '.json'));
  assert.deepEqual(grade(evidence, fixture('supported')), { ok: true, errors: [] });
  assert.deepEqual(grade(evidence, fixture('contradicted')), { ok: false, errors: ['answer'] });
  assert.deepEqual(grade(evidence, fixture('stale')), { ok: false, errors: ['edition'] });
});

test('the correction moves 29 completers and 11 other enrollments without changing totals', () => {
  const first = load('first', 'es').evidence.terms,
    revised = load('revised', 'en').evidence.terms;
  assert.deepEqual(first.T1, revised.T1);
  assert.deepEqual(first.T2.all, revised.T2.all);
  assert.equal(revised.T2.intro.c - first.T2.intro.c, 29n);
  assert.equal(first.T2.studio.n - revised.T2.studio.n, 40n);
  assert.equal(record(compare(first, 50)).deltasPP.fixed, '15/2');
  assert.equal(record(compare(revised, 50)).deltasPP.fixed, '-25/4');
});

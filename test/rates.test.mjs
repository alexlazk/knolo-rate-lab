import test from 'node:test';
import assert from 'node:assert/strict';
import { readLedger, compare, record, direction, exact } from '../lib/rates.mjs';
import { answer } from '../lib/claim.mjs';

const base = [
  'T1,intro,3,4',
  'T1,studio,2,6',
  'T1,all,5,10',
  'T2,intro,4,5',
  'T2,studio,1,5',
  'T2,all,5,10',
];
function ledger(rows) {
  return readLedger(
    ['\x60\x60\x60csv', 'term,course,completed,enrolled', ...rows, '\x60\x60\x60'].join('\n'),
  );
}

for (const [name, rows, reason] of [
  ['duplicate term/course', [...base, base[0]], /Duplicate/],
  ['negative count', ['T1,intro,-1,4', ...base.slice(1)], /unsigned/],
  ['unmarked decimal', ['T1,intro,3.2,4', ...base.slice(1)], /unsigned/],
  ['excess completions', ['T1,intro,5,4', ...base.slice(1)], /exceed/],
  ['wrong totals', [...base.slice(0, -1), 'T2,all,4,10'], /disagree/],
  ['missing row', base.slice(1), /Incomplete/],
  ['missing total', base.slice(0, -1), /nonempty/],
  ['unknown course', ['T1,misc,3,4', ...base.slice(1)], /Unexpected/],
  ['unexpected column', [base[0] + ',x', ...base.slice(1)], /Unexpected/],
])
  test('reject ' + name, () => assert.throws(() => ledger(rows), reason));

test('zero enrolled is unknown, zero completions is measured', () => {
  const no = ledger(['T1,intro,0,0', 'T1,studio,5,10', ...base.slice(2)]);
  assert.equal(record(compare(no)).deltasPP.fixed, null);
  const zero = ledger(['T1,intro,0,4', 'T1,studio,5,6', ...base.slice(2)]);
  assert.equal(record(compare(zero)).deltasPP.intro, '80');
});
test('no reversal on a combined tie or mixed movement', () => {
  assert.equal(compare(ledger(base)).verdict, 'mixed');
  assert.equal(answer(record(compare(ledger(base)))), 'no');
});
test('reference endpoints isolate each course and do not change the observed rates', () => {
  const l = ledger(base);
  assert.equal(record(compare(l, 100)).deltasPP.fixed, '5');
  assert.equal(record(compare(l, 0)).deltasPP.fixed, '-40/3');
  for (const weight of [-1, 0.1, 101, null, NaN, '20']) assert.throws(() => compare(l, weight));
});
test('a one-enrollment difference survives cross-products above the safe integer limit', () => {
  const a = ledger([
    'T1,intro,399999999999,400000000000',
    'T1,studio,5,10',
    'T1,all,400000000004,400000000010',
    'T2,intro,400000000000,400000000001',
    'T2,studio,5,10',
    'T2,all,400000000005,400000000011',
  ]);
  assert.equal(direction(compare(a).intro), 1);
  assert.equal(exact(compare(a).intro), '1/160000000000400000000000');
});

test('all 6,561 pairs of two-course tables with 1–3 seats per course', () => {
  const options = [];
  for (let n = 1; n <= 3; n++) for (let c = 0; c <= n; c++) options.push([c, n]);
  const rows = (t, [a, b], [c, d]) => [
    t + ',intro,' + a + ',' + b,
    t + ',studio,' + c + ',' + d,
    t + ',all,' + (a + c) + ',' + (b + d),
  ];
  let seen = 0;
  for (const [a, b] of options)
    for (const [c, d] of options)
      for (const [e, f] of options)
        for (const [g, h] of options) {
          const r = compare(ledger([...rows('T1', [a, b], [c, d]), ...rows('T2', [e, f], [g, h])]));
          const overall = Math.sign((e + g) * (b + d) - (a + c) * (f + h));
          const rev =
            overall !== 0 &&
            Math.sign(e * b - a * f) === -overall &&
            Math.sign(g * d - c * h) === -overall;
          assert.equal(r.verdict === 'reversal', rev);
          // Independent common-denominator calculation using small integer products.
          const fixed = e * b * h + g * d * f - (a + c) * f * h;
          assert.equal(r.fixed.n * BigInt((b + d) * f * h), BigInt(fixed) * r.fixed.d);
          assert.equal(
            (r.fixed.n * r.residual.d + r.residual.n * r.fixed.d) * r.raw.d,
            r.raw.n * r.fixed.d * r.residual.d,
          );
          seen++;
        }
  assert.equal(seen, 6561);
});

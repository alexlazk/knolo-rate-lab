// Exact arithmetic until presentation. A rounded rate must never decide direction.
const abs = (n) => (n < 0n ? -n : n);
function fraction(n, d) {
  if (d <= 0n) throw Error('Positive denominator required');
  let a = abs(n),
    b = d;
  while (b !== 0n) [a, b] = [b, a % b];
  return { n: n / a, d: d / a };
}
const plus = (a, b) => fraction(a.n * b.d + b.n * a.d, a.d * b.d);
const minus = (a, b) => fraction(a.n * b.d - b.n * a.d, a.d * b.d);
const times = (a, b) => fraction(a.n * b.n, a.d * b.d);
const one = fraction(1n, 1n);
export const value = (q) => Number(q.n) / Number(q.d);
export const exact = (q) => (q.d === 1n ? String(q.n) : q.n + '/' + q.d);
export const points = (q) => times(q, fraction(100n, 1n));
export const direction = (q) => (q.n === 0n ? 0 : q.n < 0n ? -1 : 1);

function count(s) {
  if (!/^(0|[1-9]\d{0,11})$/.test(s)) throw Error('Expected an unsigned count, at most 12 digits');
  return BigInt(s);
}

// Deliberately narrow contract: no guessing headers, missing counts or CSV dialect.
export function readLedger(text) {
  const fences = [...text.matchAll(/^\x60{3}csv\n([\s\S]*?)\n\x60{3}$/gm)];
  if (fences.length !== 1) throw Error('Expected one CSV ledger');
  const [header, ...rows] = fences[0][1].split('\n');
  if (header !== 'term,course,completed,enrolled') throw Error('Unexpected ledger header');
  const result = { T1: {}, T2: {} };
  for (const row of rows) {
    const fields = row.split(',');
    const [term, course, passed, total] = fields;
    if (
      fields.length !== 4 ||
      !['T1', 'T2'].includes(term) ||
      !['intro', 'studio', 'all'].includes(course)
    )
      throw Error('Unexpected term or course');
    const period = result[term];
    if (Object.hasOwn(period, course)) throw Error('Duplicate row');
    const c = count(passed),
      n = count(total);
    if (c > n) throw Error('Completions exceed enrollments');
    period[course] = { c, n, rate: n ? fraction(c, n) : null };
  }
  for (const p of Object.values(result)) {
    if (!p.all?.rate) throw Error('Each term needs a nonempty total');
    if (Boolean(p.intro) !== Boolean(p.studio)) throw Error('Incomplete split');
    if (p.intro && (p.intro.n + p.studio.n !== p.all.n || p.intro.c + p.studio.c !== p.all.c))
      throw Error('Course counts disagree with total');
  }
  return result;
}

function weighted(p, w) {
  return plus(times(w, p.intro.rate), times(minus(one, w), p.studio.rate));
}

// The reference is explicit. T1 shares by default, or a hypothetical percentage.
export function compare({ T1, T2 }, introPercent) {
  const raw = minus(T2.all.rate, T1.all.rate);
  if (![T1, T2].every((p) => p.intro?.rate && p.studio?.rate)) return { raw, verdict: 'unknown' };
  if (
    introPercent !== undefined &&
    (!Number.isInteger(introPercent) || introPercent < 0 || introPercent > 100)
  )
    throw Error('Reference share must be a whole percentage between 0 and 100');
  const weight =
    introPercent === undefined
      ? fraction(T1.intro.n, T1.all.n)
      : fraction(BigInt(introPercent), 100n);
  const start = weighted(T1, weight),
    end = weighted(T2, weight);
  const fixed = minus(end, start);
  const residual = minus(raw, fixed);
  const intro = minus(T2.intro.rate, T1.intro.rate);
  const studio = minus(T2.studio.rate, T1.studio.rate);
  const both = direction(intro) === direction(studio) && direction(intro) !== 0;
  const reversal = both && direction(raw) === -direction(intro);
  const verdict = reversal
    ? 'reversal'
    : both && direction(raw) === direction(intro)
      ? 'same'
      : 'mixed';
  return { raw, verdict, weight, start, end, fixed, residual, intro, studio };
}

// Exact percentage points in a portable, machine-readable record.
export function record(result) {
  const deltas = {};
  for (const key of ['raw', 'intro', 'studio', 'fixed', 'residual'])
    deltas[key] = result[key] ? exact(points(result[key])) : null;
  return {
    verdict: result.verdict,
    deltasPP: deltas,
    referenceIntroShare: result.weight ? exact(result.weight) : null,
  };
}

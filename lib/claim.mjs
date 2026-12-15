// Check the specific statement separately from the transport and the user's edition.
// The scope is one binary question, not arbitrary natural-language entailment.
export const question = {
  en: 'Did the completion rate increase in BOTH courses while falling overall?',
  es: '¿Subió la tasa de finalización en AMBOS cursos mientras bajaba la tasa global?',
};

export function answer(summary) {
  if (summary.verdict === 'unknown') return 'unknown';
  return summary.verdict === 'reversal' && summary.deltasPP.raw.startsWith('-') ? 'yes' : 'no';
}

export function grade(evidence, claim) {
  const expected = answer(evidence.summary);
  if (!claim || typeof claim !== 'object') throw Error('Expected a claim object');
  const errors = [];
  if (claim.stateRoot !== evidence.report.stateRoot) errors.push('edition');
  if (claim.receiptId !== evidence.report.receiptId) errors.push('receipt');
  if (claim.answer !== expected) errors.push('answer');
  if (claim.adjustedPP !== evidence.summary.deltasPP.fixed) errors.push('adjustedPP');
  return { ok: errors.length === 0, errors };
}

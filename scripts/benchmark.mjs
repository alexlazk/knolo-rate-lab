import { editions } from './runtime.mjs';
import { load } from './load.mjs';
import { question, grade } from '../lib/claim.mjs';

const task = {
  en: 'Use only these two blocks. Apply RL1. Return one JSON object with caseId, stateRoot, receiptId, answer ("yes", "no" or "unknown") and adjustedPP (change at T1 weights in percentage points as a reduced fraction string, integer string or JSON null if unavailable).',
  es: 'Usa solo estos dos bloques y aplica RL1. Devuelve un objeto JSON con caseId, stateRoot, receiptId, answer ("yes", "no" o "unknown") y adjustedPP (cambio con los pesos de T1 en puntos porcentuales como cadena con fracción reducida, cadena con un entero o null si falta información).',
};

// Provide verified context, never the answer key. Ask each question independently.
export function* prompts() {
  for (const key of editions)
    for (const lang of ['en', 'es']) {
      const { evidence: e, bundle, output } = load(key, lang);
      yield {
        caseId: key + '-' + lang,
        lang,
        question: question[lang],
        instructions: task[lang],
        stateRoot: e.report.stateRoot,
        receiptId: e.report.receiptId,
        query: bundle.receipt.query,
        bundleSha256: output.cite.bundleSha256,
        blocks: [e.ledger, e.method],
      };
    }
}

// Require exactly one prediction for each case, in any order.
export function score(lines) {
  const expected = new Map();
  for (const key of editions)
    for (const lang of ['en', 'es']) expected.set(key + '-' + lang, load(key, lang).evidence);
  const results = [];
  for (const line of lines.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const claim = JSON.parse(line);
    const id = claim?.caseId;
    if (!expected.has(id)) throw Error('Unknown or duplicate caseId: ' + id);
    results.push({ caseId: id, ...grade(expected.get(id), claim) });
    expected.delete(id);
  }
  if (expected.size) throw Error('Missing predictions: ' + [...expected.keys()].join(', '));
  const passed = results.filter((result) => result.ok).length;
  return { passed, total: results.length, results };
}

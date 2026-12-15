import { editions, json } from './runtime.mjs';
import { load } from './load.mjs';
import { question, grade } from '../lib/claim.mjs';

const [key, lang, claims] = process.argv.slice(2);
if (!editions.includes(key) || !Object.hasOwn(question, lang) || !claims) {
  console.error('Usage: node scripts/check.mjs <first|revised|totals> <en|es> <claim.json>');
  process.exitCode = 2;
} else {
  const { evidence } = load(key, lang);
  const result = grade(evidence, json(claims));
  console.log(
    JSON.stringify(
      { edition: key, question: question[lang], integrity: evidence.report.integrity, ...result },
      null,
      2,
    ),
  );
  if (!result.ok) process.exitCode = 1;
}

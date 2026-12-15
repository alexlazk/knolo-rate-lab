import { readFileSync } from 'node:fs';
import { score } from './benchmark.mjs';

try {
  if (process.argv.length !== 3) throw Error('Usage: node scripts/score.mjs <predictions.jsonl>');
  const report = score(readFileSync(process.argv[2], 'utf8'));
  console.log(JSON.stringify(report, null, 2));
  if (report.passed !== report.total) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}

import { writeFileSync } from 'node:fs';
import { prompts } from './benchmark.mjs';

if (process.argv.length > 3) throw Error('Usage: node scripts/cases.mjs [new-file.jsonl]');
const lines = [...prompts()].map((item) => JSON.stringify(item)).join('\n') + '\n';
if (process.argv[2]) writeFileSync(process.argv[2], lines, { flag: 'wx' });
else process.stdout.write(lines);

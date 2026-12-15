import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prompts, score } from '../scripts/benchmark.mjs';

const read = (file) =>
  readFileSync(new URL('../examples/' + file + '.jsonl', import.meta.url), 'utf8');
const gold = read('reference');

test('prompts contain only the retrieved blocks with the correct citation for each edition', () => {
  const tasks = [...prompts()];
  assert.equal(new Set(tasks.map((t) => t.caseId)).size, 6);
  assert.equal(new Set(tasks.map((t) => t.stateRoot)).size, 3);
  assert.equal(new Set(tasks.map((t) => t.receiptId)).size, 6);
  for (const task of tasks) {
    assert.equal(task.blocks.length, 2);
    assert.match(task.blocks[0].text, /term,course,completed,enrolled/);
    assert.match(task.blocks[1].text, /RL1/);
    assert(!Object.hasOwn(task, 'answer'));
    assert(!Object.hasOwn(task, 'adjustedPP'));
    assert.equal(task.lang === 'es', task.query.endsWith('finalización'));
    const [key, lang] = task.caseId.split('-');
    const output = JSON.parse(
      readFileSync(
        new URL('../evidence/' + key + '/' + lang + '.output.json', import.meta.url),
        'utf8',
      ),
    );
    assert.equal(task.bundleSha256, output.cite.bundleSha256);
    assert.equal(task.receiptId, output.verify.receiptId);
  }
});

test('independent order and CRLF input yield six correct predictions', () => {
  const lines = gold.trim().split(/\r?\n/).reverse().join('\r\n');
  assert.equal(score('\uFEFF' + lines).passed, 6);
});

test('copying one conclusion into all six correctly cited predictions gets two right', () => {
  const report = score(read('repeat-first'));
  assert.equal(report.passed, 2);
  for (const result of report.results)
    assert.deepEqual(
      result.errors,
      result.caseId.startsWith('first-') ? [] : ['answer', 'adjustedPP'],
    );
});

test('no partial scores for duplicate, omitted or extra cases', () => {
  assert.throws(() => score(gold + gold), /duplicate/);
  assert.throws(() => score(gold.slice(gold.indexOf('\n') + 1)), /Missing/);
  assert.throws(() => score(gold + '{}'), /Unknown/);
});

test('a different language receipt for the same edition still fails attribution', () => {
  const lines = gold.trim().split(/\r?\n/);
  const first = JSON.parse(lines[0]);
  first.receiptId = JSON.parse(lines[1]).receiptId;
  lines[0] = JSON.stringify(first);
  const report = score(lines.join('\n'));
  assert.equal(report.passed, 5);
  assert.deepEqual(report.results[0].errors, ['receipt']);
});

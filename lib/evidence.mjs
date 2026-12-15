import { verifyKnoloReceiptBundleV1, mountKnowledgeImageV5 } from '@knolo/core';
import { readLedger, compare, record } from './rates.mjs';

const check = (pass, message) => {
  if (!pass) throw Error(message);
};
const utf8 = new TextDecoder('utf-8', { fatal: true });

// Separate the user's requested edition, Knolo's replay, and the arithmetic.
export function inspect(image, bundle, pin) {
  const report = verifyKnoloReceiptBundleV1(bundle, image);
  check(
    report.ok && report.integrity === 'record-and-replay' && report.decision === 'allow',
    'Need an allowed, replayed query',
  );
  check(
    report.byteSha256 === pin.sha256 && report.stateRoot === pin.stateRoot,
    'Receipt is valid, but belongs to a different edition',
  );
  const { queryResult, authorization } = bundle.receipt;
  const objects = mountKnowledgeImageV5(image).objects;
  const allowed = new Set(authorization.allowedHits.map((hit) => hit.objectId));
  const blocks = new Map();
  for (const { objectId } of queryResult.hits) {
    if (!allowed.has(objectId)) continue;
    const block = objects.find((obj) => obj.id === objectId);
    check(block?.kind === 'chunk' && block.meta.scope === 'files', 'Expected a file chunk');
    check(!blocks.has(block.meta.path), 'Duplicate evidence');
    blocks.set(block.meta.path, { id: objectId, text: utf8.decode(block.bytes) });
  }
  const ledger = blocks.get('faro/ledger.md'),
    method = blocks.get('faro/method.md');
  check(blocks.size === 2 && ledger && method, 'Need both the course ledger and method');
  check(method.text.includes('Method ID / Método: RL1.'), 'Unknown comparison method');
  const terms = readLedger(ledger.text);
  return { report, ledger, method, terms, summary: record(compare(terms)) };
}

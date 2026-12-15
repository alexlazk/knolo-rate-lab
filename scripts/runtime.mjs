import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const editions = ['first', 'revised', 'totals'];
export const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const save = (path, obj) => writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
const binary = (pkg, name) => join(root, 'node_modules', '@knolo', pkg, 'bin', name + '.mjs');
const binaries = {
  cli: binary('cli', 'knolo'),
  box: binary('box', 'knolo-box'),
  mcp: binary('mcp', 'knolo-mcp'),
};

// Each replay has a fresh publisher and receiver. Never inherit a user's Knolo config.
export async function sandbox(work) {
  const dir = mkdtempSync(join(tmpdir(), 'rate lab-'));
  const env = { HOME: dir, USERPROFILE: dir, TMPDIR: dir, TEMP: dir, TMP: dir };
  for (const key of ['SystemRoot', 'ComSpec', 'Path', 'PATH', 'WINDIR']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const run = (bin, ...args) =>
    execFileSync(process.execPath, [binaries[bin], ...args], {
      cwd: dir,
      env,
      windowsHide: true,
      timeout: 30000,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  try {
    return await work({ dir, env, run });
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

// One request in flight. Ignore notifications, but never consume another request's result.
async function withServer({ dir, env }, config, consume) {
  const proc = spawn(process.execPath, [binaries.mcp, '--config', config], {
    cwd: dir,
    env,
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const exit = once(proc, 'exit');
  const reader = createInterface({ input: proc.stdout, crlfDelay: Infinity });
  const lines = reader[Symbol.asyncIterator]();
  let stderr = '',
    next = 0;
  proc.stderr.setEncoding('utf8').on('data', (d) => {
    stderr = (stderr + d).slice(-1200);
  });
  const send = (message) => proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n');
  async function rpc(method, params) {
    const id = ++next;
    send({ id, method, params });
    for (;;) {
      const { value, done } = await lines.next();
      if (done) throw new Error('MCP ended during ' + method + ' ' + stderr);
      const r = JSON.parse(value);
      if (r.id === undefined) continue;
      assert.equal(r.id, id);
      if (r.error || r.result?.isError)
        throw new Error(JSON.stringify(r.error ?? r.result.content));
      return r.result;
    }
  }
  const timer = setTimeout(() => proc.kill(), 30000);
  try {
    const hello = await rpc('initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'knolo-rate-lab', version: '1.0.0' },
    });
    assert.equal(hello.serverInfo.name, 'knolo');
    send({ method: 'notifications/initialized' });
    const tools = (await rpc('tools/list', {})).tools.map((t) => t.name);
    const call = async (name, args) => {
      assert(tools.includes(name), name);
      return (await rpc('tools/call', { name, arguments: args })).structuredContent;
    };
    return await consume(call);
  } finally {
    proc.stdin.end();
    const stop = setTimeout(() => proc.kill(), 1500);
    try {
      await exit;
    } finally {
      clearTimeout(timer);
      clearTimeout(stop);
      reader.close();
    }
  }
}

export async function query(ctx, config, term, expectedRoot) {
  return withServer(ctx, config, async (call) => {
    const imageId = 'rates';
    const checked = await call('knolo_verify', { imageId });
    assert.equal(checked.results[0].valid, true);
    assert.equal(checked.results[0].stateRoot, expectedRoot);
    const answer = await call('knolo_search', { query: term, imageIds: [imageId] });
    assert.equal(answer.hits.length, 2, 'Expected the ledger and RL1 in the same query');
    const objects = new Map();
    for (const hit of answer.hits) {
      assert.equal(hit.stateRoot, expectedRoot);
      const block = await call('knolo_get', {
        imageId,
        objectId: hit.objectId,
        stateRoot: expectedRoot,
      });
      objects.set(hit.objectId, block.content);
    }
    assert.equal(objects.size, 2);
    assert.equal(answer.receipts.length, 1);
    return { objects, receiptId: answer.receipts[0].receiptId };
  });
}

export function build(ctx, key) {
  assert(editions.includes(key));
  const { dir, run } = ctx;
  const docs = join(dir, 'faro'),
    output = join(dir, 'output'),
    shared = join(dir, 'shared');
  mkdirSync(docs);
  mkdirSync(shared);
  const sources = {
    'ledger.md': readFileSync(join(root, 'source', key, 'ledger.md'), 'utf8').trim(),
    'method.md': readFileSync(join(root, 'source', 'method.md'), 'utf8').trim(),
  };
  for (const [file, text] of Object.entries(sources)) writeFileSync(join(docs, file), text + '\n');
  const config = join(dir, 'box.json');
  save(config, {
    output,
    grokHome: dir,
    agentId: 'publisher',
    autoRebuild: false,
    scopes: {
      files: { roots: [docs] },
      skills: { roots: [] },
      memory: { roots: [] },
      transcripts: { roots: [] },
    },
  });
  run('box', 'build', '--config', config);
  run('box', 'export', '--config', config, '--out', shared, '--license', 'Apache-2.0');
  const pin = json(join(output, 'pins.json')).scopes.files;
  const pack = join(shared, 'files.v5');
  assert.deepEqual(readFileSync(pack), readFileSync(join(output, 'files.v5')));
  const mount = join(dir, 'reader.json'),
    audit = join(dir, 'audit');
  mkdirSync(audit);
  run(
    'cli',
    'mount',
    'add',
    'sha256:' + pin.sha256,
    '--path',
    pack,
    '--policy',
    join(output, 'policy.json'),
    '--config',
    mount,
    '--agent',
    'reviewer',
    '--id',
    'rates',
    '--audit-dir',
    audit,
  );
  return { mount, pack, pin: { sha256: pin.sha256, stateRoot: pin.stateRoot }, sources };
}

export function attest(ctx, pack, bundle) {
  const run = (action) =>
    JSON.parse(ctx.run('cli', 'receipt', action, resolve(bundle), '--pack', resolve(pack)));
  const verify = run('verify'),
    cite = run('cite');
  assert.equal(verify.ok, true);
  assert.equal(verify.integrity, 'record-and-replay');
  return { verify, cite };
}

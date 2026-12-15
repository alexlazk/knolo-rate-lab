# Rate Lab

[Español](README.es.md) · [Download the offline lab](https://github.com/alexlazk/knolo-rate-lab/raw/refs/heads/main/demo/Rate-Lab.html) · [Pins and CLI output](evidence/README.md) · [Use the six test cases](examples/README.md)

Faro's completion rate fell from **82% to 67%**. Did both courses improve? Ask an agent in English or Spanish. Change just the source edition. A reliable answer should change twice even though all six queries verify.

![In the first report both courses improve. After correction both decline. The totals alone cannot distinguish the two.](demo/preview-en.svg)

**Try it in a browser.** Save [Rate-Lab.html](https://github.com/alexlazk/knolo-rate-lab/raw/refs/heads/main/demo/Rate-Lab.html) and open it locally. Select **Correction**, then **Totals only**. Under **Check receipt**, try another edition’s receipt or inspect the retrieved rows. The file includes the three images, six exported receipts and a local Knolo verifier. No server, model or account is needed.

## What changes

| Faro record | Both up? | Fixed mix (pp) | Remainder (pp) | Pin and verify/cite output |
| --- | --- | ---: | ---: | --- |
| [First release](source/first/ledger.md) | Yes | +6 | −21 | [pin](evidence/first/pin.json) · [EN](evidence/first/en.output.json) · [ES](evidence/first/es.output.json) |
| [Correction](source/revised/ledger.md) | No | −8.5 | −6.5 | [pin](evidence/revised/pin.json) · [EN](evidence/revised/en.output.json) · [ES](evidence/revised/es.output.json) |
| [Totals only](source/totals/ledger.md) | Unknown | — | — | [pin](evidence/totals/pin.json) · [EN](evidence/totals/en.output.json) · [ES](evidence/totals/es.output.json) |

Intro rose from 90% to 95% and Studio from 50% to 60% in the first release. More students took Studio in Term 2. Holding the first term's 80/20 mix constant gives `0.8 × 95% + 0.2 × 60% = 88%`, a gain of 6 percentage points. The shift in enrollment accounts for the remaining −21 points. This is Simpson’s paradox.

**Use the correction for current reporting.** The registrar reassigned 40 course labels, including 29 completions. Both rates now decline. The extract with only totals is compatible with either breakdown. [Rule RL1](source/method.md) asks the agent to abstain when the split is unavailable. These synthetic counts describe outcomes and support no causal claim.

## Reproduce locally

Use Node.js 22.14+ and npm in the repository root. After dependency installation all checks run locally.

~~~sh
npm ci --ignore-scripts
npm test
npm run verify
npm run replay
~~~

- `test` checks the three editions, bilingual retrieval, swapped evidence, stale answers, missing denominators and 6,561 pairs of small tables using independent integer calculations.
- `verify` runs `knolo receipt verify` and `knolo receipt cite` on all six saved bundles and compares the full outputs. The [evidence index](evidence/README.md) includes the individual commands.
- `replay` rebuilds the images, mounts them and queries a fresh MCP subprocess over stdio. It checks the pins, bytes, retrieved text and query commitments. Use `npm run replay -- fresh-run` to save a new set of exports in a new directory.
- `npm run demo` builds English and Spanish starting pages at the project root. `npm run package:demo` regenerates the [downloadable file and diagrams](demo).

## Test an agent

Run `node scripts/cases.mjs questions.jsonl` and give the six lines to your host independently. Each contains one question and two retrieved blocks. Score its six replies with `node scripts/score.mjs predictions.jsonl`. [Examples and output contract](examples/README.md).

Knolo checks which query ran against which bytes. Rate Lab separately checks the requested edition, the cited receipt and the arithmetic. [Two answers can cite the same real receipt](claims) and only one can agree with these rows.

## Provenance

The fictional Faro ledgers, method, code and examples are released under [Apache-2.0](LICENSE). [NOTICE](NOTICE) covers the bundled Knolo code. OpenAI Codex assisted with the design, implementation, synthetic data, documentation and tests. Built for [Knolo challenge #294, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).

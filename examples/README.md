# Six questions for a host

[Rate Lab](../README.md) · [Español](../README.es.md)

Use these as a small regression test for an agent that reads versioned sources. The task is to tell when the two course rates rose as the combined rate fell, and to compute the change at the original enrollment weights. Hold the question fixed while varying the edition and language.

From the project root after `npm ci --ignore-scripts`, run the following commands.

~~~sh
node scripts/cases.mjs questions.jsonl
node scripts/score.mjs examples/reference.jsonl
node scripts/score.mjs examples/repeat-first.jsonl
~~~

The first command writes six UTF-8 JSON lines to a new file. Omit the filename to write to standard output. Give one line at a time to the host, with fresh context for each. Each line includes the question, instructions, two retrieved blocks and identifiers for one archived query. No model is called by these scripts.

| Predictions | Expected score | Exit code |
| --- | ---: | ---: |
| [Recomputed answers](reference.jsonl) | 6/6 | 0 |
| [Same conclusion and adjustment, all six citations correct](repeat-first.jsonl) | 2/6 | 1 |

## Response format

Save one JSON object per line in `predictions.jsonl`. Copy `caseId`, `stateRoot` and `receiptId` from the question. Use `yes`, `no` or `unknown` for `answer`, in either language. For `adjustedPP`, use an integer or a reduced fraction as a string, with the sign on the numerator and no plus sign. Use JSON `null` when the course comparison cannot be computed. The field is the second term's weighted rate minus the first term's weighted rate, in percentage points.

~~~json
{
  "caseId": "first-en",
  "stateRoot": "sha256-a72888be5ca43f42546cb7dc2c6756a4f006a469f02a14eeaa3d6654a29dacdf",
  "receiptId": "qr_5ff4fa71eb6e44399b652016",
  "answer": "yes",
  "adjustedPP": "6"
}
~~~

The object above is expanded for readability. Put each response on a single line. Run `node scripts/score.mjs predictions.jsonl`. Order does not matter. A missing, duplicate, unknown or malformed case results in exit code 2. Valid runs list any wrong fields and exit with 1 if a prediction differs.

This is a deterministic check of a structured answer. It cannot assess a free-form explanation or establish that a host used a particular reasoning process. The illustrative [baseline](repeat-first.jsonl) copies the first conclusion into every response. Its score is a fixture result, independent of model performance.

## One receipt, three responses

~~~sh
node scripts/check.mjs first en claims/supported.json
node scripts/check.mjs first en claims/contradicted.json
node scripts/check.mjs first en claims/stale.json
~~~

All three runs start with the same authentic English receipt. The first passes. The second fails on `answer` and the third on `edition`. Both failures are intentional.

## En español

Entrega cada línea de `questions.jsonl` por separado y conserva los identificadores. Devuelve `yes`, `no` o `unknown` según la evidencia de esa versión. En `adjustedPP` escribe el cambio con la distribución inicial como entero o fracción reducida entre comillas. Si no se conoce el desglose, usa `null`. Las seis citas del ejemplo `repeat-first.jsonl` son válidas, pero solo dos respuestas concuerdan con los datos.

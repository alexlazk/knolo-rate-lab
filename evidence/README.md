# Evidence index

[Rate Lab](../README.md) · [Español](../README.es.md)

Each output file contains the complete JSON results of two CLI calls, under `verify` and `cite`. All six return `ok: true`, `integrity: "record-and-replay"`, `decision: "allow"` and `redactedCaller: true`. The queries are `RateLab completion` and `RateLab finalización`. Both languages retrieve the same ledger and the same [method](../source/method.md) within an edition.

To check one saved receipt after `npm ci --ignore-scripts`, run these from the project root.

~~~sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify evidence/first/en.receipt.json --pack evidence/first/courses.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite evidence/first/en.receipt.json --pack evidence/first/courses.v5
~~~

Use `npm run verify` to check all six pairs. Changing just the image to `evidence/revised/courses.v5` in the first command should fail. The two editions have identical overall rates.

## First release

[Image](first/courses.v5) · [Pin](first/pin.json) · [Ledger](../source/first/ledger.md)

~~~text
sha256     b3dac883b99f0318067179b4cd39bd18194facbbeb29c74f41dd7cf4e0b66f56
stateRoot  sha256-a72888be5ca43f42546cb7dc2c6756a4f006a469f02a14eeaa3d6654a29dacdf
~~~

[EN receipt](first/en.receipt.json) · [verify and cite JSON](first/en.output.json)

~~~text
receiptId     qr_5ff4fa71eb6e44399b652016
bundleSha256  sha256-769d51793832b5638215443d7d75c0eb3b455c93f8e0f3383cf203eb4632f565
~~~

[ES receipt](first/es.receipt.json) · [verify and cite JSON](first/es.output.json)

~~~text
receiptId     qr_f3f68a11baa64741bd4ddd8b
bundleSha256  sha256-95293e5621a57bb8d051c3c281991d135422d1c0be512e44bec923d6c89c8907
~~~

## Correction

[Image](revised/courses.v5) · [Pin](revised/pin.json) · [Ledger](../source/revised/ledger.md)

~~~text
sha256     a7320068e9a774c04ed5ff74472873c907d9bbed52642d6b09c0937d06af41ec
stateRoot  sha256-4e95ef673fd8f88770f19ab6756615f98b683b9d273bfe613c33efec0335f0e9
~~~

[EN receipt](revised/en.receipt.json) · [verify and cite JSON](revised/en.output.json)

~~~text
receiptId     qr_34915087f24d4199be2c3a72
bundleSha256  sha256-e156dbd24defd0d53ed84d84d6d9284d4a9766804743e0b8d140d9d6e99b068a
~~~

[ES receipt](revised/es.receipt.json) · [verify and cite JSON](revised/es.output.json)

~~~text
receiptId     qr_86d75e60ec9e4875b1ba1ce6
bundleSha256  sha256-caac74001d9a5aed613a6881cf03f047bdd23d95fff452e7b62bd3e1f4813f4f
~~~

## Totals only

[Image](totals/courses.v5) · [Pin](totals/pin.json) · [Ledger](../source/totals/ledger.md)

~~~text
sha256     0f86aea2f3857f92645df68b257329447e22cb55f5f1ad79eea2fbdad9bae28e
stateRoot  sha256-7b7bb018ad3991d20c2a8baa9ba2137fb0a42614fed6aa15d881ed52b1947473
~~~

[EN receipt](totals/en.receipt.json) · [verify and cite JSON](totals/en.output.json)

~~~text
receiptId     qr_9165db4158ed4c5dad40edcb
bundleSha256  sha256-a9622485d5803c6080b5454bf11a00085611e6ab601dac862aaa534605da1980
~~~

[ES receipt](totals/es.receipt.json) · [verify and cite JSON](totals/es.output.json)

~~~text
receiptId     qr_287acd70207748fd96f8f895
bundleSha256  sha256-6b68e4341802fe14368c941e2d85e77d3f9718b73ef65ca3cdcbcc98b30322fd
~~~

## How to reproduce the exports

`npm run replay` runs the [publisher and receiver](../scripts/runtime.mjs) in a temporary directory per edition. It uses @knolo/box 0.1.2 to build and export only the two Faro files, @knolo/cli 6.2.11 to mount the image by SHA-256, and @knolo/mcp 0.2.4 to run `knolo_verify`, `knolo_search` and `knolo_get` over stdio. It then calls `knolo receipt export` with caller redaction, verifies the result and produces a citation.

A fresh receipt has its own timestamp and ID, so its bundle digest can change. The [replay](../scripts/replay.mjs) compares the image bytes, both pins, the ordered hits and the state, plan and result roots against the saved run for the same query. `npm run replay -- new-export` instead saves fresh outputs for inspection. The destination must be new. Keep each receipt byte-for-byte intact when checking its bundle digest.

The [reader](../lib/evidence.mjs) uses @knolo/core 6.2.4 to verify the query, check the selected pin and retrieve the two allowed file chunks. The [calculator](../lib/rates.mjs) then checks the totals and computes changes as reduced fractions. The examples assume the local source and edition selection are trusted. A receipt cannot establish whether the original registrar classified a student correctly.

Upstream guides cover [building and mounting](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [receipt bundles](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) and [citing answers](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md).

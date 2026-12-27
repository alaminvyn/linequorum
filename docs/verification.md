# LineQuorum verification

Twelve Bradbury Intelligent Contract calls reached stored finality, including an expected replay rejection and a timed-out call. Two additional EVM settlements submitted leader appeals. The signed testnet workflow below is separate from the simulated production demo.

## Deployment and receipts

- Bradbury Phase 3, chain ID 4221, protocol `linequorum/1`, workspace `LQ-BRADBURY-01`.
- Contract `0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50`. [Contract explorer](https://scan.testnet-chain.genlayer.com/address/0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50)
- Deployed source SHA-256 `bd198bd078bf7b28ac740617f68bf7724f97af3cc56429c59fe52655b1ca039f`. The deployed bytes match the local and public source at `9174be3c9a91c0de2674f457902d173481626d2a`. [Audited source](https://github.com/alaminvyn/linequorum/blob/9174be3c9a91c0de2674f457902d173481626d2a/contracts/linequorum.py)
- Finalized workspace version 9, SHA-256 `7336d94a6acbe96ab3174847ba5d4dd52c04de6bb3a76906cd65a839bc8ab1fd`. The readback was verified on December 27, 2026. [Sanitized evidence](../artifacts/bradbury-finalized.json)

The shared testnet explorer shows each EVM settlement. Use the GenLayer IDs with the Bradbury RPC to verify contract execution, consensus, and finality. All 12 GenLayer records below have stored `FINALIZED` status.

| # | Operation | Final outcome | GenLayer ID | L2 explorer |
| --- | --- | --- | --- | --- |
| 1 | Deploy | Constructor succeeded | `0xaaa49f3784af88dea7bccb371460fd0b00d6344fa6244772cf4f0e5c99907c22` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0x3dcd9e883bfc8b0894641e201d356a80776ad78cd9dd48f4b3db861ab6903592) |
| 2 | Create workspace | Workspace v1 | `0xd659412007b5482e5ab78269a969f1d772b7da9e08b38a45dd1193471bfc717e` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0x81cd2f6da434d4e2c8e25accc9e89e24beb89a62e5f1fc04b761ee3d6389dbfe) |
| 3 | Supplier policy approval | Workspace v2 | `0x8b44e1e4c2c6cbf098428d834f492bf76c2a7d6c5e7d3ea8a48b51136d71f4be` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0xfb8b7bf78befc6880f595cd9edf678b60ca070d0e6bfb749d8baf891658aad4f) |
| 4 | Receiving-party policy approval | Policy active, v3 | `0x115fd7b6a926e2b6554bb5d9c9cca4166f883c2ae3a4a955f9609f89816f3de0` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0xd3906f5b0d99ae07a1d7d488a994adc9aa7ec14231c4a0aa3350713bea8007a4) |
| 5 | Register PO-1042 | Order recorded, v4 | `0x6f03d48dba5d0e4872772ee87e3c949a981ddbb07c80e968a2bd1f18f5d531a6` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0xe3fafbee4e450054a6da47b5289a842624b7bca1f65c6be472d5891358216b13) |
| 6 | Register GRN-204 | Six-hour receipt recorded, v5 | `0x1b2bddd9f92311d8e14185ee2b8d474f16ea80e240b47f0680dd3900c31f8c9c` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0x65c79e48fc711ae60332c910525702c92b009c9fa7e09555f9f22caaf3075da8) |
| 7 | Register INV-803 | Invoice recorded, v6 | `0x1f5b498379a8dd9c96bf33c179b63d276483111c926ea1b7f9aa8bf1d7dd9f7b` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0xd7ca691288a0c78befda13841b3e821b363b3fde98dcde394576be710b326504) |
| 8 | Reconcile RUN-001 | Appeal recovered semantic decision, v7 | `0xe08a5f8c4536e31c01aba9a7b195763549e617d96e83d61b111ef01bf2967b8c` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0xf7ebd248474c41b39ca0740a665f48982c959e2e81e39706830722ea0356f6fe) |
| 9 | Replay RUN-001 | Agreed execution error, v7 unchanged | `0xca4035c86cec33f53da5663cd6564d65fdfd26124179697d70f5950f12924ee4` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0x34d7539c7ef296726d7e42d126a65a6d6ebf7399698086ee01ee7ce825982b5c) |
| 10 | Register GRN-205 | Two-hour receipt recorded, v8 | `0x0eb8af765ff7dbe54cbb820a8b688fa0f1618e4911b4077d49a7a0af63afcf8a` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0x7f4bb5950357d21fbcce80d8358debf81b660e2da59ea30e1893fcac0acf80c4) |
| 11 | Original RUN-002 | Leader timed out twice, v8 unchanged | `0x7a58bcc7ed343915837b3cff6e9b7411b4e9d168fe93d6259f4c96d3924dadff` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0x1d380704a1af590aae2bcfd078fd4607c555d4b771464ee1f6217f479b68dc76) |
| 12 | Fresh RUN-002 | Semantic decision succeeded, v9 | `0x1231c0591985c90a74465c06ce33c807a06c686cb6834d23ddfd0bae01769a4b` | [Settlement](https://scan.testnet-chain.genlayer.com/tx/0xfcb716c1bc56aa27eef742973281e6cbcfa07521630deb5cd83b57d41f7647a8) |

## Finalized reconciliation

| Check | Result |
| --- | --- |
| Semantic matching | Line 01 of `INV-803` matched 360 minutes from `GRN-204` in `RUN-001`. The fresh `RUN-002` matched another 120 minutes from `GRN-205`. |
| Incompatible line | Line 02 was incompatible in both decisions and received zero allocation. Its 60 minutes remain held in version 9. |
| Replay protection | All five validators agreed on the duplicate `RUN-001` execution error. Workspace v7 was unchanged. The exact arguments and verified source identify the duplicate-request guard. The receipt exposes the agreed error category. |
| Quantity conservation | The receipts contributed 360 and 120 minutes, leaving zero receipt residual. Invoice line 01 reconciled 480 of 480 minutes. The order consumed 480 of 600 minutes and retained 120. |
| Authorizations | The two issued test-ledger authorizations total USD 1,000.00, consisting of USD 750.00 and USD 250.00. |

## Failures, appeals, and recovery

1. Transaction 8 initially reached `UNDETERMINED` after the leader’s `Malformed semantic result` error and five nondeterministic disagreements. The retained result identifies the parser error. The original model text is unavailable. A [leader appeal](https://scan.testnet-chain.genlayer.com/tx/0x87d9c7dfef57590fb196f94c8bd8cc1fabfb0bcc536760d345c0b5b153e486e5) started a new round on the same GenLayer ID. The new decision succeeded and finalized.
2. Transaction 11 timed out before voting. Its [leader appeal](https://scan.testnet-chain.genlayer.com/tx/0x6c560afc2d94ae37a88de037b62567794c7d88465adcae567ba039c08f4ddcb9) activated a new leader, and the appealed round also timed out before voting. The original call finalized without a result and workspace v8 remained intact.
3. The owner separately approved transaction 12 on the same deployed contract. The request ID `RUN-002` was still available. The fresh call succeeded, reached majority agreement, and finalized version 9.
4. The unsigned semantic attempts for `RUN-001` and the fresh `RUN-002` returned RPC error `-32603` without a semantic result and left the workspace unchanged.

## Demo and local test evidence

The production site uses synthetic inputs and simulated AI results from GenLayer direct-mode tests. The goods workflow, credit reversal, and authorization redemption are local verification. The signed Bradbury workflow covers the caption scenario, three wallet roles, positive and negative semantic decisions, replay rejection, the later receipt, and authorization issuance.

- Earlier targeted verification recorded 16 direct tests, including 24 generated conservation cases, and seven Playwright checks for the responsive demo and wallet safeguards. The GenVM linter validated 13 public methods. [Linter result](../artifacts/genvm-lint.json)
- The recorded dependency and project scans cover the pinned release. [npm audit](../artifacts/npm-audit.json) · [Python audit](../artifacts/python-audit.json) · [Secret scan](../artifacts/secret-scan.txt)
- [Public demo](https://linequorum.vercel.app/) · [Reviewer guide](reviewer.md) · [Public source](https://github.com/alaminvyn/linequorum) · [Submission copy](../submission-assets/submission.md)

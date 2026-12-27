# LineQuorum submission package

- **Project name** LineQuorum
- **Intended submission category** Projects
- **Proposed tag** AI & Agents

## One-liner

LineQuorum reconciles differently worded orders, receipts, and invoices with GenLayer consensus and enforces one-use, quantity-conserving authorizations.

## Description

LineQuorum reconciles purchase orders, independent receipts, and supplier invoices. Exact identifiers match deterministically. When descriptions differ, GenLayer validators independently assess candidate lines. The contract checks quantity, unit, price, and currency before issuing a supplier-bound authorization. The shared ledger prevents double consumption and records disputes, corrections, and referenced credit reversals. On Bradbury, three test wallets finalized a partial reconciliation, a replay rejection, and a later reconciliation that completed the eligible balance. A deterministic backend can enforce the ledger rules. Deciding whether differently worded lines describe the same work requires independent judgment.

## Reviewer instructions

Open the demo, choose Caption production, and select Inspect line mapping to compare the order, receipt, and invoice wording. The demo uses synthetic data and simulated AI. For signed verification, use the Bradbury evidence and read-only command in the Reviewer Guide. Compare the finalized RUN-001 and fresh RUN-002 and inspect the duplicate rejection, incompatible line, and authorization ledger.

## Expected verification outcome

Bradbury workspace v9 records 480 eligible minutes across two receipts and USD 1,000.00 in issued authorizations. The incompatible invoice line received zero allocation. A duplicate request was rejected without changing state. The first semantic result recovered via appeal. The original RUN-002 and its appeal timed out, then a fresh RUN-002 finalized on the same contract.

## Project references

| Item | Verified reference |
| --- | --- |
| Repository | [alaminvyn/linequorum](https://github.com/alaminvyn/linequorum) |
| Website | [LineQuorum demo](https://linequorum.vercel.app/) |
| Logo | [1024 × 1024 RGBA PNG](project-logo.png), 15,964 bytes |
| Bradbury contract | [`0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50`](https://scan.testnet-chain.genlayer.com/address/0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50) |
| Deployment | [L2 settlement](https://scan.testnet-chain.genlayer.com/tx/0x3dcd9e883bfc8b0894641e201d356a80776ad78cd9dd48f4b3db861ab6903592) · GenLayer ID `0xaaa49f3784af88dea7bccb371460fd0b00d6344fa6244772cf4f0e5c99907c22` |
| Fresh finalized RUN-002 | [L2 settlement](https://scan.testnet-chain.genlayer.com/tx/0xfcb716c1bc56aa27eef742973281e6cbcfa07521630deb5cd83b57d41f7647a8) · GenLayer ID `0x1231c0591985c90a74465c06ce33c807a06c686cb6834d23ddfd0bae01769a4b` |
| Verification | [Receipts, appeals, and recovery](../docs/verification.md) · [Sanitized evidence](../artifacts/bradbury-finalized.json) · [Independent readback](../docs/reviewer.md#verify-finalized-bradbury-state) |

## Form check

The public [Project Explorer](https://portal.genlayer.foundation/builders/explorer) lists AI & Agents and Developer Tools as filters. Confirm the selectable tags, maximum tag count, required fields and upload constraints in the signed-in Projects form. [Builder guidance](https://portal.genlayer.foundation/how-it-works/) describes GitHub OAuth repository verification and steward review.

| Text | Actual characters | Preparation limit |
| --- | ---: | ---: |
| One-liner | 153 | 180 |
| Description | 729 | 1,000 |
| Expected verification outcome | 374 | 500 |

The limits above are the project brief’s preparation limits. The logo meets the brief’s 1024 × 1024 PNG and 2 MB targets.

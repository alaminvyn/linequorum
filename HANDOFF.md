# LineQuorum handoff

**Phase — public reviewer release. Verdict — HOLD for submission.**

Workspace `~/Downloads/LineQuorum`, branch `main`. Audited implementation and evidence commit `1b0069b4e6ccc8d431cff41f5c4a018f7118cd44`. Run `git log -1 --oneline` for the current checkout revision. The exact audited contract source digest is `bd198bd078bf7b28ac740617f68bf7724f97af3cc56429c59fe52655b1ca039f`.

## Verified

- Python 3.12.16, GenLayerPY 0.19.2, GenLayer Test 0.30.2, GenVM Linter 0.11.1rc2, pinned GenVM v0.4 runner and manager v0.6.0-rc14.
- Node 26.15.1, npm 11.21.3, GenLayerJS 2.2.1 and Transaction Kit 0.1.0-rc.1.
- Bradbury and Clarke share chain 4221 and use different consensus deployments. Studionet is chain 61999. All three passed unsigned construction and live policy quotation using the current source. [Probe](artifacts/rpc-preflight.jsonl)
- 16 direct tests and seven browser tests passed. The signed Studio test is intentionally gated. Production build, GenVM lint, logo checks and dependency scans passed. [Audit](docs/verification.md)

## Resume

1. Review locally using `npm run dev` or build and preview with `npm run build && npm run preview`. See [reviewer steps](docs/reviewer.md).
2. Wait for EpochLatch verification to finish and for the owner to release the transaction hold. Use the [Bradbury plan](docs/bradbury-verification.md) to select three dedicated test wallets, verify balances and execute the agreed sequence.
3. Keep the signed source, deployment and test transaction IDs, successful and rejected outcomes, finalized readback, explorer links and measured profile or limitation in `artifacts/`. The local reviewer records use direct mode and synthetic evidence.
4. Update the already published reviewer app with the finalized contract address once verified. Add contract and transaction references to the [submission draft](submission-assets/submission.md).
5. The owner controls Builder Portal review and submission.

Public release is live at [linequorum.vercel.app](https://linequorum.vercel.app/) with the [public GitHub source](https://github.com/alaminvyn/linequorum). Signed deployment, funded wallet selection and the deployed contract address remain pending.

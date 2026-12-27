# LineQuorum

LineQuorum is a commercial reconciliation workspace backed by a GenLayer Intelligent Contract. A buyer registers the purchase order, a receiving party acknowledges delivery independently, and a supplier registers an invoice. Compatible exact identifiers take the deterministic path. For differently worded records, validators independently classify constrained order–receipt–invoice candidates. The contract allocates conserved quantities and issues a supplier-bound, one-use authorization.

## Explore the demo workspace

Use Node.js 22.12 or later and install from the pinned lockfile.

```sh
npm ci
npm run dev
```

Open [LineQuorum](https://linequorum.vercel.app/) or [the local app](http://127.0.0.1:5173). The default scenario shows 10 hours ordered, 6 acknowledged and 8 invoiced. Six hours reconcile and two remain held. Open **Inspect line mapping** to inspect each source line and use **Scenario explorer** to follow the duplicate, mismatch, excess, late receipt and credit cases. Switch to **Packaging components** for the goods example.

Demo scenarios use synthetic records and saved results from GenLayer direct-mode contract tests with mocked model responses. The semantic test cases also replay the validator callback. Live mode requires a deployed LineQuorum address and displays finalized contract state. Use the [Reviewer Guide](docs/reviewer.md) to inspect the demo and reproduce the live readback.

## Finalized Bradbury verification

The deployed contract finalized workspace `LQ-BRADBURY-01` at version 9. Validators matched 480 eligible minutes across two receipts, rejected the incompatible invoice line, and agreed on the duplicate-request error. Two issued authorizations total USD 1,000.00 in the test ledger.

The signed record includes 12 finalized contract calls and two leader appeals. An appeal recovered the first reconciliation. The original later reconciliation and its appeal timed out, and a separately approved fresh `RUN-002` succeeded on the same contract.

[Contract explorer](https://scan.testnet-chain.genlayer.com/address/0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50) · [Finalized receipts and recovery history](docs/verification.md) · [Sanitized evidence](artifacts/bradbury-finalized.json)

## Verify locally

Use Python 3.12 for the pinned developer tools. The GenLayer direct runner obtains the GenVM release on its first run or reuses the local cache.

```sh
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.lock
GENVM_VERSION=v0.6.0-rc14 .venv/bin/genvm-lint check contracts/linequorum.py
GENVM_VERSION=v0.6.0-rc14 .venv/bin/pytest tests/direct -q
npx playwright install chromium
npm test
npm run build
.venv/bin/python scripts/scan-secrets.py
```

Use `LINEQUORUM_CHROME` to point Playwright at a local Chrome executable. Use the [Reviewer Guide](docs/reviewer.md) to reproduce the demo evidence.

## Protocol and integration

| Reference | Contents |
| --- | --- |
| [Architecture](docs/architecture.md) | Authority, role agreement, consensus and conservation |
| [Document format](docs/document-format.md) | Canonical JSON, validated CSV, UBL and Peppol field mapping |
| [Security](docs/security.md) | Evidence handling, replay, wallet checks and trust assumptions |
| [Deployment plan](docs/deployment.md) | Bradbury configuration, signed QA and fee profiling |
| [Reviewer guide](docs/reviewer.md) | Wallet-free scenarios and independent live verification |
| [Submission draft](submission-assets/submission.md) | Project copy, verified references, and logo |

An authorization represents application-level commercial reconciliation. Live input is public, including descriptions, quantities and prices. Use synthetic or intentionally sanitized data.

MIT licensed.

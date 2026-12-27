# Bradbury verification plan

The original plan is retained for reproduction. The completed run used 12 contract calls and two leader appeals. See the [finalized verification record](verification.md) for the exact outcomes and links.

Execute only after the owner releases the blockchain hold and other verification using the same wallets has finished. Use separate dedicated test wallets or wait until every shared wallet has cleared its pending transactions. Keep LineQuorum writes serial even when different wallets sign them.

## Network and roles

| Item | Expected identity |
| --- | --- |
| Network | Bradbury Phase 3 |
| Chain ID | 4221 |
| Intelligent Contract RPC | https://rpc.bradbury.genlayer.com |
| Wallet L2 RPC | https://rpc.testnet-chain.genlayer.com |
| AddressManager | `0x0192C6C9482251790965B7136352B26234d81d79` |
| ConsensusMain | `0x0f4F0e05475723790E4a2ed0598370783C300926` |
| Genesis block hash | `0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4` |
| Contract source SHA-256 | `bd198bd078bf7b28ac740617f68bf7724f97af3cc56429c59fe52655b1ca039f` |

Clarke shares chain 4221 and the wallet RPC. Verify Bradbury's AddressManager from the pinned SDK preset before signing. [GenLayer networks](https://docs.genlayer.com/developers/networks)

- **Buyer** deploys, creates the workspace with the other two addresses, submits the purchase order, and signs evaluations and the duplicate test.
- **Receiving party** approves the initial policy and independently signs the 6-hour and 2-hour receipt acknowledgments.
- **Supplier** approves the policy and signs the 8-hour invoice. The supplier is the only participant who can redeem its authorization and propose its credit.

Record all three distinct public addresses and check their GEN balances using unsigned L2 reads. Confirm no shared wallet has pending activity from another project and identify who will confirm each signature.

## Minimum signed sequence

The minimum for the approved positive, partial, replay and later-receipt evidence is **11 broadcasts** across three wallets. The replay is expected to finalize with an execution error. If preflight prevents broadcasting the deliberately rejected replay, capture that rejection as unsigned evidence and report ten broadcasts. Do not claim a finalized rejection in that case.

| Tx | Signer | Action | Required evidence before advancing |
| ---: | --- | --- | --- |
| 1 | Buyer | Deploy the audited contract, no constructor arguments | Finalized successful execution, deployed address, exact source match and protocol marker |
| 2 | Buyer | Create a workspace with semantic policy and the three addresses | Version 1, buyer approval and pending policy |
| 3 | Supplier | Approve initial policy at version 1 | Version 2 and supplier assent |
| 4 | Receiving party | Approve policy at version 2 | Version 3 and active agreed policy |
| 5 | Buyer | Register the synthetic 10-hour PO | Version 4 and immutable order digest |
| 6 | Receiving party | Register the first 6-hour receipt | Version 5 and independent receipt digest |
| 7 | Supplier | Register the 8-hour invoice | Version 6 and invoice digest |
| 8 | Buyer | Reconcile with fresh request `RUN-001` | Version 7, semantic edge, 360 minutes and USD 750 authorized, 120 minutes held |
| 9 | Buyer | Replay `RUN-001` using current version 7 | Duplicate-request error, ledger and version unchanged |
| 10 | Receiving party | Register the later 2-hour receipt | Version 8 and 120 minutes of new receipt capacity |
| 11 | Buyer | Reconcile the original invoice with fresh request `RUN-002` | Version 9, 120 additional minutes and USD 250 authorized, 480 cumulative minutes reconciled |

Refresh latest-final state before quoting each dependent write. Verify execution independently of FINALIZED and capture the decision digest, authorization, receipt capacity, and journal version. Record the first broadcast hash before polling. If a submission is ambiguous or delayed, resolve its status before retrying.

For the full caption trace, add seven broadcasts on the same contract. After the later receipt and before the second successful allocation, register and evaluate the mismatched invoice and the excessive invoice. After the second successful allocation, redeem the first authorization, propose a credit against the second, and accept that credit with the buyer. Confirm the mismatched and excessive invoices consume no receipt capacity and the 120-minute credited amount is retired on the invoice line. The goods trace adds seven more writes in a second workspace with the same three test parties and no second deployment.

## Fee estimate

The unsigned Bradbury low-preset quote reverified on 2026-12-27 at 09:35:43 UTC was **0.003000000000018429 GEN** per network-default quote. Use this only as an indicative deposit baseline. Method costs, transaction gas and returned deposits depend on live policy and actual execution. Quote each exact write immediately before signing. Record quote time, account, method and consensus identity. Do not substitute a rate from Clarke or Studio.

| Scenario | Broadcasts | Indicative aggregate deposits, before gas |
| --- | ---: | ---: |
| Minimum signed scenario | 11 | 0.033 GEN |
| Full caption trace | 18 | 0.054 GEN |
| Caption and goods traces | 25 | 0.075 GEN |

For the minimum sequence, the illustrative gross deposit allocation is 0.018 GEN buyer, 0.009 GEN receiving party, and 0.006 GEN supplier, plus wallet-estimated gas. These are planning figures, not funding targets or spend caps. The finalized sequence is documented separately from these baseline fee estimates. [Unsigned fee evidence](../artifacts/rpc-preflight.jsonl), [GenLayer fee profiling](https://docs.genlayer.com/developers/decentralized-applications/fee-profiling-and-estimation)

Use `node scripts/readback.mjs bradbury CONTRACT WORKSPACE TX_ID...` to preserve finalized evidence. Publish the exact deployment and transaction references only after checking the outcomes and source bytes.

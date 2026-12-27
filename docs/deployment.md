# Deployment plan

Public deployment and repository publication are owner approval steps. Use dedicated test wallets, and confirm each signed transaction through its authorized signer. The Builder Portal review and submission remain with the owner.

## Network and tooling

| Network | Chain ID | Intelligent Contract RPC | AddressManager |
| --- | ---: | --- | --- |
| Bradbury Phase 3 | 4221 | https://rpc.bradbury.genlayer.com | `0x0192C6C9482251790965B7136352B26234d81d79` |
| Clarke | 4221 | https://rpc.clarke.genlayer.com | `0xA79dA7c238905fD0F10298cD579B0733ad1B1d0E` |
| Studionet | 61999 | https://studio.genlayer.com/api | Studio returns the `0x0000000000000000000000000000000000000001` sentinel |

Bradbury is the preferred public verification target. The public testnet wallet RPC is `https://rpc.testnet-chain.genlayer.com`. Use the GenLayer node endpoint for Intelligent Contract methods. Bradbury and Clarke share the wallet RPC, the public explorer and balances. Verify the consensus manager in addition to chain ID 4221. The package and explorer checks are recorded in [verification](verification.md). [GenLayer networks](https://docs.genlayer.com/developers/networks), [GenLayer validator setup](https://docs.genlayer.com/validators/setup-guide)

The frontend pins GenLayerJS 2.2.1 and Transaction Kit 0.1.0-rc.1. The Kit embeds GenLayerJS 2.0.0-rc.1 and receives the current SDK’s explicit network preset. The modern SDK verifies the manager, address and finalized contract readback. Pinned Python uses GenLayerPY 0.19.2, GenLayer Test 0.30.2 and GenVM Linter 0.11.1rc2. To read a public testnet with Python, retain its SDK chain configuration and explicitly set `endpoint="https://rpc.bradbury.genlayer.com"` for Bradbury or the corresponding Clarke node endpoint. The Python presets ship the shared L2 URL.

Bradbury and Clarke reply to JSON-RPC POSTs but reject browser OPTIONS preflight with HTTP 405. The Vite local and preview servers proxy two fixed paths to the verified nodes. Vercel uses corresponding fixed external rewrites. These routes transport public RPC calls while the GenLayer contract owns the state and decisions. Studio accepts cross-origin POST directly. After public deployment, verify the rewrites from the deployed origin using `LINEQUORUM_PREVIEW_URL` and `node scripts/smoke-preview.mjs`. [Vercel external rewrites](https://vercel.com/docs/routing/rewrites)

## Unsigned checks

```sh
LINEQUORUM_DEPLOY_DATA="$(.venv/bin/python scripts/encode-deploy.py)" \
  node scripts/probe.mjs bradbury clarke studionet
shasum -a 256 contracts/linequorum.py
```

The probe uses no wallet. It checks RPC, CORS response, chain ID, genesis, consensus manager, constructor execution and live fee policy. A fee deposit quote in a probe is a network preset at that instant. It does not measure per-method allocations.

## Deployment and minimum signed verification

1. Confirm the target, buyer, receiving party and supplier test addresses. Verify the testnet balances for those public addresses through the L2 RPC. Confirm the deploy fee and gas in the authorized test wallet. Current contract code is `contracts/linequorum.py` with no constructor arguments. The documented CLI line is 0.40.0 or later, and 0.40.5 was available. Before using a CLI preset, confirm its displayed node endpoint and consensus contracts against the table above. [CLI tools and usage](https://docs.genlayer.com/developers/intelligent-contracts/tools/genlayer-cli)
2. Deploy once. Confirm successful execution, finalized state and source bytes. Set `VITE_LINEQUORUM_NETWORK=bradbury` and `VITE_LINEQUORUM_CONTRACT_ADDRESS` to the verified address to enable live mode.
3. Configure a new workspace and approve its policy from all three parties. Register the synthetic order, first receipt and invoice using the corresponding roles. Reconcile and verify 6 hours allocated while 2 remain held. Confirm one repeated request rejects without changing the ledger. Register a later 2-hour receipt and verify a second successful allocation.
4. Record signed transaction IDs, consensus status, execution outcome, before and after state, source commit and exact source SHA-256. Record the EVM settlement transaction hashes separately when available. The read-only [capture script](../scripts/readback.mjs) matches the deployed source and collects the finalized workspace state.
5. With GitHub publishing approval, verify the signed-in owner account and create one new public repository, then push the reviewed commit. With Vercel production approval, import only that repository, use the checked-in Vite build configuration, and add the two public frontend variables. Verify anonymous access, desktop and mobile flows, and public explorer links from a fresh browser session.

## Measured fees

Use finalized Studio receipts for method-specific measurements after authorized signatures. The direct suite needs no local validator or model infrastructure. The opt-in integration test validates the Studio lifecycle, runs the signed caption scenario and leaves per-method fee observations.

```sh
LINEQUORUM_SIGNED_RUN=OWNER_APPROVED .venv/bin/gltest tests/integration -v -s \
  --network studionet --fee-profile artifacts/studionet-fee-profile.json
```

For this optional operator-run test, dedicated signers are provided locally through `LINEQUORUM_TEST_BUYER_KEY`, `LINEQUORUM_TEST_SUPPLIER_KEY` and `LINEQUORUM_TEST_RECEIVER_KEY`. Use Studio and keep the credentials local. Browser QA requires only the authorized wallet and can be run without these environment variables.

Trace the observed methods and branches before applying a profile in production. A profile stored under `src/profiles/studionet.json`, `bradbury.json` or `clarke.json` must include the correct `chainId`, `addressManager`, `contract`, measurements and method keys. Do not carry a Studio profile to a public testnet. For uncovered writes the UI quotes a live network-wide preset and labels it as such. [Transaction Kit](https://docs.genlayer.com/developers/decentralized-applications/transaction-kit-integration), [Fee profiling](https://docs.genlayer.com/developers/decentralized-applications/fee-profiling-and-estimation)

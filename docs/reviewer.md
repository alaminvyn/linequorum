# Reviewer guide

Open [LineQuorum](https://linequorum.vercel.app/) or start the [local app](../README.md#explore-the-demo-workspace). Use **Demo workspace** and leave the wallet disconnected.

## Caption production

The default scenario shows a partial approval of 6 hours against an 8-hour invoice and 10-hour purchase order. **Inspect line mapping** shows the candidate, basis, outcome and three different original lines. Open a document to inspect its full record, signer and digest.

| Stage | Inspect |
| --- | --- |
| Evidence registered | 10 hours ordered, 6 acknowledged and 8 invoiced. There is no allocation yet. |
| Partial approval | A semantic path opens a USD 750.00 authorization using 6 hours. Two remain held. |
| Duplicate blocked | Reusing the request ID reverts. A fresh request cannot allocate the 6 consumed hours a second time. |
| Mismatch held | Voice-over recording fails to match caption timing. The independent second receipt still has 2 available hours. |
| Over-invoice held | A 12-hour invoice exceeds the 10-hour PO and opens no authorization. |
| Later receipt applied | The second independent acknowledgment allows 2 more hours to reconcile. |
| Credit applied | A buyer-accepted supplier credit reverses those 2 hours. They return to the receipt and remain retired on the original invoice revision. |

## Packaging components

Open **Workspaces** and choose **Packaging components**. The candidate table distinguishes 60 cartons matched by exact identifiers from 40 edge guards matched across different descriptions. An invoice line with a conflicting SKU stays held. Select each edge to see its three reference lines. Quantity totals represent the selected invoice and related order and receipts.

## Reproduce the simulated demo

The samples in `src/reviewer` are saved GenLayer direct-mode readbacks, using synthetic documents and mocked model labels. Regenerate them with:

```sh
LINEQUORUM_CAPTURE=1 GENVM_VERSION=v0.6.0-rc14 .venv/bin/pytest tests/direct/test_trace.py -q
```

The source SHA-256 embedded in each trace identifies the contract tested. The tests repeat the validator callback for semantic stages and verify quantity, durable decisions, versioned evidence and one-use authorization state. These local fixtures are the source of the simulated results in the demo.

## Verify finalized Bradbury state

Use the repository’s pinned Node dependencies and run this read-only command from the repository root.

```sh
node scripts/readback.mjs bradbury 0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50 LQ-BRADBURY-01 \
  0xe08a5f8c4536e31c01aba9a7b195763549e617d96e83d61b111ef01bf2967b8c \
  0xca4035c86cec33f53da5663cd6564d65fdfd26124179697d70f5950f12924ee4 \
  0x7a58bcc7ed343915837b3cff6e9b7411b4e9d168fe93d6259f4c96d3924dadff \
  0x1231c0591985c90a74465c06ce33c807a06c686cb6834d23ddfd0bae01769a4b
```

The script checks network identity and deployed source, reads finalized workspace version 9, and reports lifecycle and execution separately. Expect successful returns for the recovered `RUN-001` and fresh `RUN-002`, an agreed execution error for the replay, and a finalized original `RUN-002` with no votes.

Compare the two decisions in the returned state. Line 01 received 360 and then 120 minutes from distinct receipts. Line 02 stayed incompatible. The two issued authorizations are USD 750.00 and USD 250.00. The demo’s goods and credit scenarios remain local test evidence. [Contract explorer](https://scan.testnet-chain.genlayer.com/address/0xcB2358a3D9d8c77DEB3367c3F9a0179E44186f50) · [Full receipt and appeal history](verification.md)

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

## Verify provenance

The samples in `src/reviewer` are saved GenLayer direct-mode readbacks, using synthetic documents and mocked model labels. Regenerate them with:

```sh
LINEQUORUM_CAPTURE=1 GENVM_VERSION=v0.6.0-rc14 .venv/bin/pytest tests/direct/test_trace.py -q
```

The source SHA-256 embedded in each trace identifies the contract tested. The tests repeat the validator callback for semantic stages and verify quantity, durable decisions, versioned evidence and one-use authorization state. Local samples do not provide independent public network votes or finalized transactions.

After deployment, an independent reviewer can use `node scripts/readback.mjs bradbury CONTRACT WORKSPACE TX_ID...` to verify live finalized state, exact deployed source bytes and execution outcomes. The script checks successful execution separately from lifecycle finality. See the [deployment plan](deployment.md) and [verification record](verification.md).

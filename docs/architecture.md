# Reconciliation architecture

The browser imports records, prepares writes, and renders state. The GenLayer Intelligent Contract authenticates signers, controls candidate selection and accounting, and creates authorizations. There is no privileged backend, relayer, or outside mapping service.

## Record lifecycle

1. The buyer creates a workspace under a stable ID and designates separate receiving and supplier addresses. All three sign the initial policy. A replacement requires the current parties and any newly assigned addresses to approve the same proposal digest.
2. The active buyer signs order revisions. The receiving party signs receipt or service acceptance revisions. The supplier signs invoice revisions. Stable case-insensitive IDs, monotonic revisions, canonical descriptions, and digests identify immutable records.
3. A buyer or supplier reconciles a selected invoice against its order and all current receipt records for that order, using the expected workspace version and a unique request ID.
4. The contract filters incompatible references, SKUs, units, prices and currencies, then identifies exact paths and builds a bounded set of semantic candidates. Validated edges enter the deterministic capacity allocator.
5. A positive allocation locks capacity and issues one authorization. The original invoice signer can redeem it once. Redeeming changes the authorization status. It sends no commercial funds.
6. The original supplier can propose a credit against a complete authorization. The buyer can accept or decline it. Acceptance releases order and receipt capacity, retires that credited quantity on the stable invoice line across corrections, and leaves the original allocation and credit linked in the journal.

Document corrections append a revision with the same order reference and stable line IDs. An actively allocated revision cannot be replaced until its relevant authorizations are reversed. An open dispute blocks new allocation on its invoice line and must be closed before correction.

## Consensus boundary

An explicit order-line reference or a matching workspace catalog SKU anchors an evidence line. Contradictory references and SKUs veto an edge even if another identifier agrees. If both invoice and receipt unambiguously anchor the same order line, GenVM can use that edge directly. Semantic interpretation uses a frozen candidate matrix with the three submitted descriptions and IDs, limited to 24 eligible edges. The contract strips quantities, pricing authority and all decision-making controls from model output. It accepts a complete ID-to-label map with exactly the labels `match`, `ambiguous`, and `incompatible`.

LineQuorum uses a custom Equivalence Principle via `gl.vm.run_nondet`. Each validator receives the same original evidence snapshot, repeats the classification independently, and compares the complete typed verdict map. A valid JSON structure alone cannot validate a proposal. Common embedded instruction patterns cause a guarded ambiguity before a prompt is sent. The prompt explicitly treats the evidence as data, excludes external fetches, and requires agreement on the specific commercial deliverable. An ambiguous line without a safe exact anchor holds capacity instead of resolving to a guess.

A conventional deterministic backend can normalize identifiers and balance exact quantities. When descriptions lack shared identifiers, it needs a trusted operator, maintained equivalence mapping, or off-chain judge to assert that the parties described the same deliverable. Here the independent validator judgment admits candidate edges under the agreed policy. The contract then determines the accounting consequences.

## Conservation invariants

| Dimension | Enforced rule |
| --- | --- |
| Order | Active allocations per order revision line are at most its ordered base quantity. |
| Receipt | Active allocations per receipt revision line are at most its acknowledged base quantity across all invoices. |
| Invoice | Active allocations plus approved credits per invoice revision line are at most that line’s quantity. |
| Money | Unit prices are integers in currency minor units. Matching requires price equality after exact conversion and an identical currency. A partial allocation must represent an integral number of minor units. |
| Units | Same-code matching or agreed HUR/MIN and KGM/GRM conversions. C62 is each. Cross-dimension edges are excluded. |
| Authorization | The digest includes contract, workspace, policy, decision, expected ledger version, original supplier, issuer, and revision-bound allocation rows. The supplier can redeem once. One accepted credit can reverse the allocation once. |
| Concurrency | Every state-changing method after creation checks the expected workspace version. A local nonce or an optimistic browser read never overrides contract state. Write commit is atomic. |
| Exceptions | Incompatible, ambiguous, disputed or ineligible edges allocate nothing. Historical outcomes remain inspectable after newer evidence invalidates their current hold indicators. |

The active ledger is recomputed from issued and redeemed authorizations. Reversed authorizations contribute to retired invoice capacity. Ordered, acknowledged and invoiced quantities are read from signed current records. Reconciled, residual, held, disputed and credited quantities are exposed per line. Held and disputed are subsets of residual.

Within one invoice, the allocator prioritizes exact anchors and then stable IDs. Multiple interchangeable paths can split quantities across order and receipt lines. Addresses, records and model labels cannot provide custom allocation quantities. The bounded greedy allocator favors reproducibility and conservative outcomes, with no global optimum guarantee across competing invoices.

## Workspace scope

A workspace stores up to 48 distinct documents, eight lines per document, 32 revisions per ID, 192 accepted writes, a 420 KB serialized state budget, and 24 candidate edges per evaluation. These caps define a pilot-sized reconciliation ledger. A workspace that reaches its event or storage limit becomes unavailable for further writes, including credit and correction. Plan the scope and leave room for follow-up actions. Larger deployments need sharding or a sustainable event and evidence storage design.

## References

- [GenLayer Intelligent Contracts](https://docs.genlayer.com/developers/intelligent-contracts/first-intelligent-contract)
- [GenLayer developer skills](https://github.com/genlayerlabs/skills)
- [OASIS UBL 2.4](https://docs.oasis-open.org/ubl/os-UBL-2.4/UBL-2.4.html)
- [Peppol Invoice line](https://docs.peppol.eu/poacc/billing/3.0/syntax/ubl-invoice/cac-InvoiceLine/)

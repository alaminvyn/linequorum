export type Kind = 'order' | 'receipt' | 'invoice';
export type Role = 'buyer' | 'supplier' | 'receiver';
export type Mode = 'semantic' | 'identifiers';
export type Address = `0x${string}`;
export type Arg = string | number | boolean;
export type Operation = { method: string; args: Arg[]; subject: string; title: string };
export type Unit = 'HUR' | 'MIN' | 'C62' | 'KGM' | 'GRM';
export type Line = {
  id: string; description: string; quantity: number; unit: Unit; sku: string; orderLine: string;
  currency?: string; unitPrice?: number;
};
export type DocumentInput = { id: string; orderId: string; revision: number; lines: Line[] };
export type Document = DocumentInput & { kind: Kind; author: Address; digest: string; policy: string };
export type Policy = { version: number; roles: Record<Role, Address>; mode: Mode; conversions: boolean; digest: string };
export type Balance = { unit: Unit; recorded: number; reconciled: number; residual: number; credited: number; held: number; disputed: number };
export type Edge = {
  edge: string; orderLine: string; receiptId: string; receiptLine: string; receiptRevision: number;
  receiptDigest: string; invoiceLine: string; method: 'exact' | 'semantic' | 'guard';
  verdict: 'match' | 'ambiguous' | 'incompatible';
};
export type Allocation = {
  edge: string; orderKey: string; orderLine: string; receiptKey: string; receiptId: string; receiptLine: string;
  invoiceKey: string; invoiceCreditKey: string; invoiceLine: string; quantity: number; unit: Unit; currency: string; value: number;
};
export type Decision = {
  request: string; digest: string; version: number; basedOnVersion: number; evidenceEpoch: number;
  invoiceId: string; invoiceRevision: number; invoiceDigest: string; orderId: string; orderRevision: number;
  orderDigest: string; policyDigest: string; actor: Address; method: 'semantic' | 'exact' | 'constraints';
  edges: Edge[]; outcomes: { line: string; allocated: number; heldAtDecision: number; reason: string }[];
  authorization?: string;
};
export type Authorization = {
  id: string; participant: Address; issuedBy: Address; decision: string; policy: string; workspace: string;
  contract: Address; allocations: Allocation[]; status: 'issued' | 'used' | 'reversed'; credit?: string; basedOnVersion: number;
};
export type Credit = { id: string; authorization: string; reason: string; author: Address; digest: string; status: 'pending' | 'accepted' | 'declined' };
export type Dispute = { invoice: string; line: string; revision: number; actor: Address; reason: string; open: boolean };
export type JournalEvent = { version: number; kind: string; subject: string; actor: Address };
export type Workspace = {
  id: string; title: string; version: number; evidenceEpoch: number; policies: Policy[];
  pendingPolicy: { policy: Policy; required: Address[]; approved: Address[] } | null;
  documents: Record<Kind, Record<string, Document[]>>; decisions: Record<string, Decision>;
  authorizations: Record<string, Authorization>; credits: Record<string, Credit>;
  disputes: Record<string, Dispute>; events: JournalEvent[]; ledger: Record<string, Balance>;
};
export type Stage = { label: string; explanation: string; invoice: string; request?: string | null; state: Workspace };
export type Trace = { sourceSha256: string; provenance: string; initial: number; stages: Stage[] };

export const kinds: Kind[] = ['order', 'receipt', 'invoice'];
export const kindTitle: Record<Kind, string> = { order: 'Purchase order', receipt: 'Receipt acknowledgment', invoice: 'Invoice' };
export const docRoles: Record<Kind, Role> = { order: 'buyer', receipt: 'receiver', invoice: 'supplier' };
export const roleOrder: Role[] = ['buyer', 'receiver', 'supplier'];
export const roleTitle: Record<Role, string> = { buyer: 'Buyer', receiver: 'Receiving party', supplier: 'Supplier' };
export const unitLabels: Record<Unit, string> = { HUR: 'h', MIN: 'min', C62: 'units', KGM: 'kg', GRM: 'g' };
export const units: Record<Unit, { base: Unit; factor: number }> = {
  HUR: { base: 'MIN', factor: 60 }, MIN: { base: 'MIN', factor: 1 }, C62: { base: 'C62', factor: 1 },
  KGM: { base: 'GRM', factor: 1000 }, GRM: { base: 'GRM', factor: 1 },
};
export const reasons: Record<string, string> = {
  disputed: 'Disputed by a participant', already_accounted: 'Already accounted for',
  identifier_conflict: 'Conflicting item identifier', unit_conflict: 'Incompatible units',
  currency_conflict: 'Currency differs from order', price_conflict: 'Unit price differs from order',
  invoice_exceeds_order: 'Invoice exceeds order quantity', awaiting_receipt: 'Awaiting eligible receipt',
  order_exhausted: 'Order capacity exhausted', receipt_exhausted: 'Receipt capacity already consumed',
  identifiers_required: 'Exact identifiers required', ambiguous: 'Ambiguous evidence', incompatible: 'Different commercial item',
  capacity_remaining: 'Invoice balance remains open', reconciled: 'Reconciled',
};
export const actions: Record<string, string> = {
  create_workspace: 'Workspace created', propose_policy: 'Policy proposed', approve_policy: 'Policy approved',
  register_document: 'Document registered', reconcile: 'Reconciliation evaluated', redeem: 'Authorization redeemed',
  propose_credit: 'Credit proposed', resolve_credit: 'Credit resolved', open_dispute: 'Dispute opened', close_dispute: 'Dispute closed',
};
export function short(value: string, length = 8) { return value.length > length * 2 ? value.slice(0, length) + '…' + value.slice(-4) : value; }
export function documents(state: Workspace, kind: Kind) { return Object.values(state.documents[kind]).map(history => history.at(-1)!); }
export function getBalance(state: Workspace, doc: Document, line: Line) { return state.ledger[doc.digest + '/' + line.id]; }
export function money(value: number, currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(value / 100);
}
export function amount(quantity: number, unit: Unit, presentation: Unit = unit) {
  const divisor = units[presentation].base === unit ? units[presentation].factor : 1;
  // Display exact canonical units whenever conversion would create a fractional presentation.
  const chosen = quantity % divisor === 0 ? presentation : unit;
  return new Intl.NumberFormat('en').format(chosen === presentation ? quantity / divisor : quantity) + ' ' + unitLabels[chosen];
}

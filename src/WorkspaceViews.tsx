import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, BookOpen, Check, ChevronDown, CircleAlert, ClipboardList, FileCheck2,
  FileText, Fingerprint, GitMerge, History, Layers3, Link2, PackageCheck, Scale, ShieldCheck, Users } from 'lucide-react';
import { FlowArtwork } from './Graphics';
import {
  actions, amount, docRoles, documents, getBalance, kindTitle, kinds, money, reasons, roleOrder, roleTitle, short, units,
  type Address, type Decision, type Document, type Edge, type JournalEvent, type Kind, type Operation, type Stage,
  type Unit, type Workspace,
} from './protocol';

export function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'green' | 'amber' | 'neutral' | 'red' }) {
  return <span className={'pill pill-' + tone}>{children}</span>;
}
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="empty"><Layers3 size={22} /><h3>{title}</h3>{children && <p>{children}</p>}</div>;
}

const kindIcon = { order: ClipboardList, receipt: PackageCheck, invoice: FileText };

export function OverviewHero({ state, review, onOpen }: { state: Workspace; review: boolean; onOpen: () => void }) {
  return <section className="hero">
    <FlowArtwork />
    <div className="hero-inner">
      <div className="hero-kicker"><span /> {review ? 'SYNTHETIC WORKSPACE' : 'FINALIZED WORKSPACE'}</div>
      <h1>{state.title}</h1>
      <p>Reconcile purchase orders, delivery evidence and invoices across independent commercial parties.</p>
      <button className="button hero-button" onClick={onOpen}>Inspect line mapping <ArrowRight size={16} /></button>
    </div>
  </section>;
}

export function EvidenceCards({ state, visible, onInspect }: {
  state: Workspace; visible: Document[]; onInspect: (document: Document) => void;
}) {
  return <div className="evidence-cards">
    {kinds.map(kind => {
      const Icon = kindIcon[kind];
      const docs = visible.filter(doc => doc.kind === kind);
      const doc = docs[0];
      return <article className={'evidence-card evidence-' + kind} key={kind}>
        <div className="evidence-top"><span className="doc-icon"><Icon size={19} /></span><span>{kindTitle[kind]}</span>
          <span className="evidence-role">{roleTitle[docRoles[kind]]}</span></div>
        {doc ? <>
          <button className="evidence-title" onClick={() => onInspect(doc)}>{doc.id}<ArrowDownRight size={16} /></button>
          <p>{doc.lines[0].description}{doc.lines.length > 1 ? ' +' + (doc.lines.length - 1) + ' lines' : ''}</p>
          <div className="evidence-footer"><code>REV {doc.revision}</code><span>{docs.length > 1 ? docs.length + ' records' : short(state.policies.at(-1)?.roles[docRoles[kind]] ?? doc.author, 6)}</span></div>
        </> : <p>Awaiting a signed record</p>}
      </article>;
    })}
  </div>;
}

type ScopeGroup = { unit: Unit; presentation: Unit; ordered: number; acknowledged: number; invoiced: number;
  reconciled: number; residual: number; held: number; disputed: number; credited: number };
function measure(state: Workspace, visible: Document[]): ScopeGroup[] {
  const groups = new Map<Unit, ScopeGroup>();
  visible.forEach(doc => doc.lines.forEach(line => {
    const balance = getBalance(state, doc, line);
    if (!balance) return;
    const base = units[line.unit].base;
    let group = groups.get(base);
    if (!group) {
      group = { unit: base, presentation: base === 'MIN' ? 'HUR' : base === 'GRM' ? 'KGM' : base, ordered: 0, acknowledged: 0,
        invoiced: 0, reconciled: 0, residual: 0, held: 0, disputed: 0, credited: 0 };
      groups.set(base, group);
    }
    if (doc.kind === 'order') group.ordered += balance.recorded;
    if (doc.kind === 'receipt') group.acknowledged += balance.recorded;
    if (doc.kind === 'invoice') {
      group.invoiced += balance.recorded;
      group.reconciled += balance.reconciled;
      group.residual += balance.residual;
      group.held += balance.held;
      group.disputed += balance.disputed;
      group.credited += balance.credited;
    }
  }));
  return [...groups.values()];
}

export function ScopeMetrics({ state, visible }: { state: Workspace; visible: Document[] }) {
  const groups = useMemo(() => measure(state, visible), [state, visible]);
  if (!groups.length) return null;
  const tiles = [
    { label: 'Ordered', property: 'ordered', icon: ClipboardList, note: 'Purchase order scope' },
    { label: 'Acknowledged', property: 'acknowledged', icon: PackageCheck, note: 'Signed receipt records' },
    { label: 'Invoiced', property: 'invoiced', icon: FileText, note: visible.find(doc => doc.kind === 'invoice')?.id ?? 'Invoice scope' },
    { label: 'Reconciled', property: 'reconciled', icon: Check, note: 'Active authorization' },
  ] as const;
  return <section className="balance-section" aria-label="Quantity balances">
    {groups.map(group => <div key={group.unit}>
      <div className="metric-grid">{tiles.map(({ label, property, icon: Icon, note }) =>
        <article className={'metric ' + (property === 'reconciled' ? 'metric-highlight' : '')} key={label}>
          <div className="metric-label"><span>{label}</span><Icon size={17} /></div>
          <strong>{amount(group[property], group.unit, group.presentation)}</strong>
          <span className="metric-note">{note}</span>
        </article>)}</div>
      {group.invoiced > 0 && <div className="capacity">
        <div className="capacity-label"><strong>Invoice capacity</strong><span>{amount(group.reconciled, group.unit, group.presentation)} of {amount(group.invoiced, group.unit, group.presentation)} reconciled</span></div>
        <div className="progress" role="meter" aria-label="Reconciled invoice quantity" aria-valuenow={group.reconciled} aria-valuemin={0} aria-valuemax={group.invoiced}>
          <i style={{ width: 100 * group.reconciled / group.invoiced + '%' }} />
          <i className="bar-credit" style={{ width: 100 * group.credited / group.invoiced + '%' }} />
        </div>
        <div className="capacity-legend">
          <span><i className="swatch active" />{amount(group.reconciled, group.unit, group.presentation)} reconciled</span>
          <span><i className="swatch" />{amount(group.residual, group.unit, group.presentation)} residual</span>
          <span>{amount(group.held, group.unit, group.presentation)} held</span>
          {group.disputed > 0 && <span>{amount(group.disputed, group.unit, group.presentation)} disputed</span>}
          {group.credited > 0 && <span><i className="swatch credited" />{amount(group.credited, group.unit, group.presentation)} credited</span>}
        </div>
      </div>}
    </div>)}
  </section>;
}

export function Replay({ stages, index, onChange }: { stages: Stage[]; index: number; onChange: (index: number) => void }) {
  return <section className="replay" aria-label="Reviewer timeline">
    <div className="replay-top"><div className="replay-title"><History size={16} /> Scenario replay</div><Pill>Local contract readback</Pill></div>
    <div className="stage-list">{stages.map((stage, i) =>
      <button key={stage.label} aria-current={index === i ? 'step' : undefined} onClick={() => onChange(i)}>{stage.label}</button>
    )}</div>
    <p>{stages[index].explanation}</p>
  </section>;
}

export function Mapping({ state, decision, onInspect }: {
  state: Workspace; decision?: Decision; onInspect: (document: Document) => void;
}) {
  const [selected, setSelected] = useState<string>();
  if (!decision) return <Empty title="No evaluation at this step">Select an evaluated reviewer step or submit reconciliation from a live workspace.</Empty>;
  const activeEdge = decision.edges.find(edge => edge.edge === selected) ?? decision.edges[0];
  const authorization = decision.authorization ? state.authorizations[decision.authorization] : null;
  const resolve = (edge?: Edge) => [
    state.documents.order[decision.orderId]?.find(doc => doc.digest === decision.orderDigest),
    edge ? state.documents.receipt[edge.receiptId]?.find(doc => doc.digest === edge.receiptDigest) : undefined,
    state.documents.invoice[decision.invoiceId]?.find(doc => doc.digest === decision.invoiceDigest),
  ];
  const sources = resolve(activeEdge);
  const lineIds = [activeEdge?.orderLine, activeEdge?.receiptLine, activeEdge?.invoiceLine];
  return <section className="mapping-panel">
    <div className="mapping-top">
      <span className="mapping-symbol"><GitMerge size={22} /></span>
      <div><h3>{decision.method === 'semantic' ? 'Semantic line mapping' : decision.method === 'exact' ? 'Identifier line mapping' : 'Accounting constraints'}</h3>
        <span>{decision.request} · {decision.invoiceId} rev {decision.invoiceRevision} · workspace version {decision.version}</span></div>
      <Pill tone={authorization && authorization.status !== 'reversed' ? 'green' : 'amber'}>
        {authorization ? authorization.status === 'reversed' ? 'Credit applied' : 'Authorization issued' : 'No new allocation'}
      </Pill>
    </div>
    {decision.edges.length > 0 && <>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Scrollable candidate table">
        <table><caption className="sr-only">Candidate edges</caption><thead><tr><th>Candidate</th><th>Order line</th><th>Receipt line</th><th>Invoice line</th><th>Basis</th><th>Verdict</th></tr></thead>
        <tbody>{decision.edges.map(edge => <tr key={edge.edge} className={activeEdge?.edge === edge.edge ? 'selected' : ''}>
          <td><button className="edge-button" onClick={() => setSelected(edge.edge)} aria-pressed={activeEdge?.edge === edge.edge}><Link2 size={15} />{edge.edge}</button></td>
          <td>{edge.orderLine}</td><td>{edge.receiptId} · {edge.receiptLine}</td><td>{edge.invoiceLine}</td>
          <td>{edge.method === 'exact' ? 'Exact identifier' : edge.method === 'guard' ? 'Instruction guard' : 'Semantic evidence'}</td>
          <td><Pill tone={edge.verdict === 'match' ? 'green' : edge.verdict === 'ambiguous' ? 'amber' : 'red'}>{edge.verdict}</Pill></td>
        </tr>)}</tbody></table>
      </div>
      <div className="edge-evidence">
        {sources.map((doc, index) => {
          const line = doc?.lines.find(line => line.id === lineIds[index]);
          return doc && <div key={doc.digest}>
            <button className="text-button" onClick={() => onInspect(doc)}>{kindTitle[doc.kind]} <ArrowDownRight size={14} /></button>
            <p>{line?.description}</p><code>{doc.id} / {line?.id}</code>
          </div>;
        })}
      </div>
    </>}
    <ul className="result-list">
      {decision.outcomes.map(outcome => <li key={outcome.line}>
        <span className="result-icon">{outcome.allocated ? <Check size={15} /> : <CircleAlert size={15} />}</span>
        <span>Line {outcome.line} · {reasons[outcome.reason] ?? outcome.reason}</span>
        <strong>{authorization?.allocations.some(part => part.invoiceLine === outcome.line) ?
          authorization.allocations.filter(part => part.invoiceLine === outcome.line).map(part =>
            amount(part.quantity, part.unit, sources[2]?.lines.find(line => line.id === outcome.line)?.unit ?? part.unit)).join(' + ') + ' allocated' : '0 allocated'}</strong>
      </li>)}
    </ul>
    <details className="digest"><summary>Decision reference <Fingerprint size={15} /></summary><code>{decision.digest}</code></details>
  </section>;
}

export function DocumentLibrary({ state, revision, onInspect, onImport, editable }: {
  state: Workspace; revision?: number; onInspect: (doc: Document) => void; onImport: (kind: Kind) => void; editable: boolean;
}) {
  return <div className="doc-library">
    {kinds.map(kind => <section className="card doc-group" key={kind}>
      <div className="card-head"><h2>{kindTitle[kind]}s</h2>{editable && <button className="button button-small" onClick={() => onImport(kind)}>Register {kind}</button>}</div>
      {documents(state, kind).length === 0 ? <Empty title="No records" /> : documents(state, kind).map(doc => {
        const versions = state.documents[kind][doc.id];
        return <details className="doc-row" key={doc.digest} open={doc.revision === revision || undefined}>
          <summary><FileText size={17} /><strong>{doc.id}</strong><span>{doc.lines.length} {doc.lines.length === 1 ? 'line' : 'lines'}</span><ChevronDown size={16} /></summary>
          {versions.slice().reverse().map(version => <button key={version.digest} className="revision-button" onClick={() => onInspect(version)}>
            Revision {version.revision}<code>{short(version.digest, 10)}</code><ArrowRight size={15} />
          </button>)}
        </details>;
      })}
    </section>)}
  </div>;
}

export function Participants({ state, account, run, onPropose }: { state: Workspace; account: Address | null;
  run: (operation: Operation) => void; onPropose: () => void }) {
  const active = state.policies.at(-1);
  const pending = state.pendingPolicy;
  const policy = active ?? pending?.policy;
  const canApprove = pending && account && pending.required.includes(account) && !pending.approved.includes(account);
  return <div className="stack">
    <section className="card participants">
      <div className="card-head"><h2>Signing roles</h2>{active?.roles.buyer === account && <button className="button button-small" onClick={onPropose}>Propose policy</button>}</div>
      {policy && roleOrder.map(role => <div className="participant" key={role}><span className="doc-icon"><Users size={17} /></span>
        <div><strong>{roleTitle[role]}</strong><code>{policy.roles[role]}</code></div>
        <Pill tone={active ? 'green' : 'neutral'}>{active ? 'Active' : 'Proposed'}</Pill>
      </div>)}
    </section>
    {pending && <section className="card">
      <div className="card-head"><h2>Policy v{pending.policy.version} approval</h2><Pill tone="amber">{pending.approved.length} / {pending.required.length} signed</Pill></div>
      <div className="card-body">
        <p>{pending.policy.mode === 'semantic' ? 'Exact identifiers and semantic consensus' : 'Exact identifiers only'} · {pending.policy.conversions ? 'Conversions enabled' : 'Same-unit matching'}</p>
        <ul className="plain-list">{roleOrder.map(role => <li key={role}><strong>{roleTitle[role]}</strong> <code>{pending.policy.roles[role]}</code></li>)}</ul>
        <ul className="plain-list">{pending.required.map(signer => <li key={signer}><code>{signer}</code> <Pill tone={pending.approved.includes(signer) ? 'green' : 'amber'}>{pending.approved.includes(signer) ? 'Signed' : 'Awaiting signature'}</Pill></li>)}</ul>
        {canApprove && <button className="button button-primary" onClick={() => run({ method: 'approve_policy', title: 'Approve policy',
          subject: pending.policy.digest, args: [state.id, state.version, pending.policy.digest] })}>Review policy signature</button>}
      </div>
    </section>}
    <section className="card"><div className="card-head"><h2>Policy versions</h2></div>
      {state.policies.length ? state.policies.slice().reverse().map(policy => <details className="doc-row" key={policy.digest}>
        <summary><Scale size={17} /><strong>Version {policy.version}</strong><span>{policy.mode === 'semantic' ? 'Semantic' : 'Identifiers'}</span><ChevronDown size={16} /></summary>
        <div className="card-body"><p>{policy.conversions ? 'Bounded unit conversion enabled' : 'Same-unit matching'}</p>
          {roleOrder.map(role => <p key={role}>{roleTitle[role]} <code>{policy.roles[role]}</code></p>)}<code>{policy.digest}</code></div>
      </details>) : <Empty title="Policy pending">Commercial writes begin after every initial participant approves.</Empty>}
    </section>
  </div>;
}

export function Exceptions({ state, account, onDispute, run }: { state: Workspace; account: Address | null;
  onDispute: () => void; run: (operation: Operation) => void }) {
  const policy = state.policies.at(-1);
  const mayDispute = account && (policy?.roles.buyer === account || policy?.roles.supplier === account);
  const decisions = Object.values(state.decisions).sort((a,b) => b.version - a.version);
  return <div className="stack">
    <section className="card">
      <div className="card-head"><h2>Invoice disputes</h2>{mayDispute && <button className="button button-small" onClick={onDispute}>Open dispute</button>}</div>
      {Object.keys(state.disputes).length === 0 && <Empty title="No disputes">Invoice lines held by accounting rules appear in the decision history.</Empty>}
      {Object.entries(state.disputes).map(([key, dispute]) => <div className="record-row" key={key}>
        <div><strong>{dispute.invoice} · line {dispute.line}</strong><p>{dispute.reason}</p></div>
        <Pill tone={dispute.open ? 'amber' : 'green'}>{dispute.open ? 'Open' : 'Closed'}</Pill>
        {dispute.open && dispute.actor === account && <button className="button button-small" onClick={() => run({
          method: 'close_dispute', title: 'Close invoice dispute', subject: dispute.invoice + '/' + dispute.line,
          args: [state.id, state.version, dispute.invoice, dispute.line],
        })}>Close dispute</button>}
      </div>)}
    </section>
    <section className="card"><div className="card-head"><h2>Decision exceptions</h2></div>
      {decisions.flatMap(decision => decision.outcomes.filter(outcome => outcome.heldAtDecision > 0).map(outcome =>
        <div className="record-row" key={decision.request + outcome.line}><div><strong>{decision.invoiceId} · Line {outcome.line}</strong>
          <p>{reasons[outcome.reason] ?? outcome.reason}</p></div><Pill tone="amber">Historical hold</Pill><code>{decision.request}</code></div>
      ))}
      {!decisions.some(decision => decision.outcomes.some(outcome => outcome.heldAtDecision > 0)) && <Empty title="No held decisions" />}
    </section>
  </div>;
}

export function AuthorizationHistory({ state, account, onCredit, run }: { state: Workspace; account: Address | null;
  onCredit: (id: string) => void; run: (operation: Operation) => void }) {
  const list = Object.values(state.authorizations).sort((a,b) => b.basedOnVersion - a.basedOnVersion);
  const buyer = state.policies.at(-1)?.roles.buyer;
  return <div className="stack"><section className="card">
    <div className="card-head"><h2>Issued authorizations</h2><Pill>{list.length} records</Pill></div>
    {!list.length && <Empty title="No authorizations">A matched line must have eligible order, receipt and invoice capacity.</Empty>}
    {list.map(auth => {
      const decision = Object.values(state.decisions).find(item => item.digest === auth.decision);
      const pending = Object.values(state.credits).some(credit => credit.authorization === auth.id && credit.status === 'pending');
      return <article className="authorization" key={auth.id}>
        <div className="record-row"><span className="doc-icon"><ShieldCheck size={19} /></span>
          <div><strong>{decision?.invoiceId ?? 'Reconciliation authorization'}</strong><p>{decision?.request} · {short(auth.id, 10)}</p></div>
          <Pill tone={auth.status === 'reversed' ? 'amber' : 'green'}>{auth.status}</Pill></div>
        <div className="auth-lines">{auth.allocations.map(part => <div key={part.edge}>
          <span>{part.receiptId} / {part.receiptLine} <ArrowRight size={13} /> Invoice line {part.invoiceLine}</span>
          <strong>{amount(part.quantity, part.unit, state.documents.invoice[decision?.invoiceId ?? '']?.find(doc => doc.digest === decision?.invoiceDigest)?.lines.find(line => line.id === part.invoiceLine)?.unit)}</strong>
          <strong>{money(part.value, part.currency)}</strong>
        </div>)}</div>
        <details className="digest"><summary>Authorization reference <Fingerprint size={15} /></summary><code>{auth.id}</code><p>Authorized supplier <code>{auth.participant}</code></p></details>
        {account === auth.participant && !pending && auth.status !== 'reversed' && <div className="card-actions">
          {auth.status === 'issued' && <button className="button button-small button-primary" onClick={() => run({
            method: 'redeem', title: 'Redeem one-use authorization', subject: auth.id, args: [state.id, state.version, auth.id],
          })}>Redeem once</button>}
          <button className="button button-small" onClick={() => onCredit(auth.id)}>Propose full credit</button>
        </div>}
      </article>;
    })}
  </section>
  <section className="card"><div className="card-head"><h2>Credit notes</h2></div>
    {!Object.keys(state.credits).length && <Empty title="No credits recorded" />}
    {Object.values(state.credits).map(credit => <div className="record-row" key={credit.id}>
      <div><strong>{credit.id}</strong><p>{credit.reason}</p><code>{short(credit.authorization, 12)}</code></div>
      <Pill tone={credit.status === 'accepted' ? 'green' : 'amber'}>{credit.status}</Pill>
      {account && account === buyer && credit.status === 'pending' && <div className="card-actions">
        {[true, false].map(approve => <button key={String(approve)} className="button button-small" onClick={() => run({
          method: 'resolve_credit', title: approve ? 'Accept referenced credit' : 'Decline credit', subject: credit.id,
          args: [state.id, state.version, credit.id, approve],
        })}>{approve ? 'Accept' : 'Decline'}</button>)}
      </div>}
    </div>)}
  </section></div>;
}

export function Journal({ events }: { events: JournalEvent[] }) {
  return <section className="card"><div className="card-head"><h2>Workspace journal</h2><Pill>{events.length} writes</Pill></div>
    {[...events].reverse().map(event => <div className="record-row" key={event.version}>
      <span className="doc-icon"><History size={17} /></span><div><strong>{actions[event.kind] ?? event.kind}</strong>
        <p><code>{short(event.subject, 14)}</code> · {short(event.actor, 8)}</p></div><Pill>v{event.version}</Pill>
    </div>)}
  </section>;
}

export function DeveloperGuide({ source, onInspect}: { source?: string; onInspect: () => void }) {
  return <div className="stack">
    <section className="card guide"><div className="card-head"><h2><BookOpen size={21} /> Integrate LineQuorum</h2></div>
      <div className="card-body">
        <h3>Read commercial state</h3><p>Check <code>get_protocol()</code> for <code>linequorum/1</code>. Read a workspace using the latest finalized transaction variant. The JSON includes immutable document revisions, decisions, authorization allocations and line balances.</p>
        <pre>{[
          "import { TransactionHashVariant } from 'genlayer-js/types';",
          'const result = await client.readContract({',
          "  address: contract, functionName: 'get_workspace', args: [workspaceId],",
          '  transactionHashVariant: TransactionHashVariant.LATEST_FINAL,',
          '});',
          'const ledger = JSON.parse(result);',
        ].join('\n')}</pre>
        <h3>Submit a reconciliation</h3><p>Use a buyer or supplier wallet, the current workspace version, an invoice ID and a new request ID. Quote the write with Transaction Kit. Confirm final execution and inspect the journal and authorization.</p>
        <pre>{["const tx = { kind: 'write', address: contract, method: 'reconcile',",
          '  args: [workspaceId, ledger.version, invoiceId, requestId] };',
          "const quote = await kit.estimate({ preset: 'low' }, tx);",
          '// Verify the fee policy, account and deployment before requesting a signature.',
        ].join('\n')}</pre>
        <h3>Handle commercial evidence</h3><p>Use sanitized or intentionally public records. Document descriptions, values and participant addresses are public in live mode. A digest identifies a record; it does not hide its contents.</p>
        {source && <p>Reviewer source digest <code>{source}</code></p>}
        <button className="button" onClick={onInspect}>Open document import <ArrowRight size={16} /></button>
      </div>
    </section>
  </div>;
}

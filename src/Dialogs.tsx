import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2, FileUp, X } from 'lucide-react';
import { exampleDocument, identifier, parseDocument } from './import';
import { docRoles, documents, kindTitle, roleTitle, type Address, type Document, type DocumentInput, type Kind,
  type Operation, type Workspace } from './protocol';
import { isAddress } from './network';
import { Pill } from './WorkspaceViews';

export function Modal({ title, close, children, wide = false }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} className={wide ? 'modal modal-wide' : 'modal'} onCancel={event => { event.preventDefault(); close(); }} aria-label={title}>
    <div className="modal-header"><h2>{title}</h2><button aria-label="Close dialog" className="icon-button" onClick={close}><X size={21} /></button></div>
    <div className="modal-body">{children}</div>
  </dialog>;
}

export function Inspect({ document, close }: { document: Document; close: () => void }) {
  const { id, orderId, revision, kind, lines, author, digest, policy } = document;
  const input = { id, orderId, revision, lines };
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(input, null, 2)], { type: 'application/json' }));
    const link = documentElement('a');
    link.href = url;
    link.download = id + '-r' + revision + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <Modal title={kindTitle[kind] + ' · ' + id} close={close} wide>
    <div className="inspection-meta"><Pill>Revision {revision}</Pill><Pill>{roleTitle[docRoles[kind]]}</Pill><span>Order {orderId}</span></div>
    <div className="table-scroll"><table><thead><tr><th>Line</th><th>Original description</th><th>Quantity</th><th>Identifiers</th><th>Unit price</th></tr></thead>
      <tbody>{lines.map(line => <tr key={line.id}>
        <td><code>{line.id}</code></td><td>{line.description}</td><td>{line.quantity} {line.unit}</td>
        <td>{[line.sku && 'SKU ' + line.sku, line.orderLine && 'PO line ' + line.orderLine].filter(Boolean).join(' / ') || 'Unspecified'}</td>
        <td>{line.currency ? line.unitPrice + ' ' + line.currency + ' minor units' : '—'}</td>
      </tr>)}</tbody></table></div>
    <dl className="metadata"><dt>Author</dt><dd><code>{author}</code></dd><dt>Policy digest</dt><dd><code>{policy}</code></dd><dt>Record digest</dt><dd><code>{digest}</code></dd></dl>
    <button className="button" onClick={download}>Download canonical JSON</button>
  </Modal>;
}
function documentElement<K extends keyof HTMLElementTagNameMap>(tag: K) { return document.createElement(tag); }

export function Import({ kind, close, canRegister, onRegister, onKind }: {
  kind: Kind; close: () => void; canRegister: boolean; onRegister: (record: DocumentInput) => void;
  onKind: (kind: Kind) => void;
}) {
  const [format, setFormat] = useState<'json' | 'csv'>('json');
  const [input, setInput] = useState('');
  const [parsed, setParsed] = useState<DocumentInput>();
  const [error, setError] = useState('');
  function load(value: string, nextFormat = format) {
    setFormat(nextFormat);
    setInput(value);
    setParsed(undefined);
    setError('');
  }
  function validate() {
    try { setParsed(parseDocument(input, kind, format)); setError(''); }
    catch (error) { setParsed(undefined); setError(error instanceof Error ? error.message : 'Invalid document.'); }
  }
  return <Modal title={kindTitle[kind] + ' import'} close={close} wide>
    <p className="muted">Upload or paste one bounded record. Prices use integer minor units. Live registration publishes the record and requires the {roleTitle[docRoles[kind]].toLowerCase()} wallet.</p>
    <div className="import-tools">
      <label>Document type<select value={kind} onChange={event => onKind(event.target.value as Kind)}>
        {Object.entries(kindTitle).map(([key, title]) => <option value={key} key={key}>{title}</option>)}
      </select></label>
      <label>Format<select value={format} onChange={event => load(input, event.target.value as typeof format)}><option value="json">Canonical JSON</option><option value="csv">LineQuorum CSV</option></select></label>
      <label className="button file-label"><FileUp size={16} /> Choose file
        <input type="file" accept=".json,.csv,text/csv,application/json" aria-label="Upload JSON or CSV" onChange={async event => {
          const file = event.target.files?.[0];
          if (!file) return;
          if (file.size > 9000) { setError('Document exceeds 9,000 UTF-8 bytes.'); setParsed(undefined); return; }
          if (!/\.(json|csv)$/i.test(file.name)) { setError('Choose a .json or .csv document.'); setParsed(undefined); return; }
          try { load(await file.text(), /\.csv$/i.test(file.name) ? 'csv' : 'json'); }
          catch { setError('The selected file could not be read.'); setParsed(undefined); }
        }} />
      </label>
      <button className="text-button" onClick={() => load(JSON.stringify(exampleDocument(kind), null, 2), 'json')}>Load synthetic example</button>
    </div>
    <label>Document text<textarea className="mono" rows={9} value={input} onChange={event => load(event.target.value)} placeholder={format === 'json' ? '{ "id": "PO-1042", … }' : 'documentId,orderId,revision,id,description,quantity,unit,sku,orderLine…'} /></label>
    {error && <div className="notice notice-error" role="alert">{error}</div>}
    {parsed && <div className="notice notice-good" role="status"><CheckCircle2 size={18} /><span>{parsed.id} · Revision {parsed.revision} · {parsed.lines.length} validated lines</span></div>}
    <div className="card-actions">
      <button className="button" onClick={validate} disabled={!input.trim()}>Validate document</button>
      {parsed && canRegister && <button className="button button-primary" onClick={() => onRegister(parsed)}>Review registration <ArrowRight size={16} /></button>}
      {parsed && !canRegister && <span className="muted">Validation only in this session</span>}
    </div>
  </Modal>;
}

export type FormType = 'create' | 'policy' | 'reconcile' | 'credit' | 'dispute';
const formTitles = { create: 'Create commercial workspace', policy: 'Propose policy version', reconcile: 'Evaluate invoice',
  credit: 'Propose referenced credit', dispute: 'Open invoice dispute' };

function useOpForm() {
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>, build: (fields: FormData) => void) {
    event.preventDefault();
    try { build(new FormData(event.currentTarget)); setError(''); }
    catch (error) { setError(error instanceof Error ? error.message : 'Check the form inputs.'); }
  }
  return { error, submit };
}
function text(fields: FormData, name: string) { return String(fields.get(name) ?? '').trim(); }
function participant(fields: FormData, name: string) {
  const value = text(fields, name);
  if (!isAddress(value)) throw new Error('Enter a nonzero ' + name + ' wallet address.');
  return value.toLowerCase();
}

export function OperationForm({ type, state, account, selectedInvoice, authorization, close, onRun }: {
  type: FormType; state: Workspace | null; account: Address | null; selectedInvoice?: string; authorization?: string;
  close: () => void; onRun: (operation: Operation) => void;
}) {
  const { error, submit } = useOpForm();
  const policy = state?.policies.at(-1);
  const invoices = state ? documents(state, 'invoice') : [];
  const [invoice, setInvoice] = useState(selectedInvoice || invoices[0]?.id || '');
  const [request] = useState(() => 'RUN-' + crypto.randomUUID());
  const title = formTitles[type];
  function build(fields: FormData) {
    if (type === 'create' || type === 'policy') {
      const buyer = type === 'policy' ? participant(fields, 'buyer') : account;
      const supplier = participant(fields, 'supplier');
      const receiver = participant(fields, 'receiver');
      if (!buyer || new Set([buyer, supplier, receiver]).size !== 3) throw new Error('Choose three distinct participant wallets.');
      const mode = text(fields, 'mode');
      const conversions = fields.get('conversions') === 'on';
      if (type === 'create') {
        const subject = identifier(text(fields, 'id'), 'Workspace ID');
        onRun({ method: 'create_workspace', title, subject, args: [subject, text(fields, 'title'), supplier, receiver, mode, conversions] });
      } else if (state) {
        onRun({ method: 'propose_policy', title, subject: state.id,
          args: [state.id, state.version, buyer, supplier, receiver, mode, conversions] });
      }
      return;
    }
    if (!state) throw new Error('Open a finalized workspace first.');
    const base = [state.id, state.version];
    if (type === 'reconcile') {
      const subject = identifier(text(fields, 'request'), 'Request ID');
      onRun({ method: 'reconcile', title, subject, args: [...base, identifier(invoice, 'Invoice ID'), subject] });
    } else if (type === 'credit' && authorization) {
      const subject = identifier(text(fields, 'credit'), 'Credit note ID');
      onRun({ method: 'propose_credit', title, subject, args: [...base, authorization, subject, text(fields, 'reason')] });
    } else if (type === 'dispute') {
      const line = identifier(text(fields, 'line'), 'Line ID');
      onRun({ method: 'open_dispute', title, subject: invoice + '/' + line, args: [...base, invoice, line, text(fields, 'reason')] });
    }
  }
  return <Modal title={title} close={close}>
    <form className="stack form-stack" onSubmit={event => submit(event, build)}>
      {type === 'create' && <><label>Workspace title<input name="title" required maxLength={100} placeholder="Caption production" /></label>
        <label>Workspace ID<input name="id" required maxLength={40} placeholder="CAPTION-2026" /></label></>}
      {(type === 'create' || type === 'policy') && <>
        {type === 'policy' && <label>Buyer address<input name="buyer" required defaultValue={policy?.roles.buyer} /></label>}
        <label>Supplier address<input name="supplier" required defaultValue={policy?.roles.supplier} placeholder="0x…" /></label>
        <label>Receiving-party address<input name="receiver" required defaultValue={policy?.roles.receiver} placeholder="0x…" /></label>
        <label>Reconciliation policy<select name="mode" defaultValue={policy?.mode}><option value="semantic">Exact identifiers and semantic consensus</option><option value="identifiers">Exact identifiers only</option></select></label>
        <label className="checkbox"><input type="checkbox" name="conversions" defaultChecked={policy?.conversions ?? true} /> Allow predefined unit conversions</label>
      </>}
      {(type === 'reconcile' || type === 'dispute') && <label>Invoice<select value={invoice} onChange={event => setInvoice(event.target.value)} required>
        <option value="">Select invoice</option>{invoices.map(doc => <option key={doc.id}>{doc.id}</option>)}</select></label>}
      {type === 'reconcile' && <><label>Unique request ID<input name="request" required maxLength={40} defaultValue={request} /></label>
        <p className="muted">The contract evaluates eligible evidence and allocates only the remaining order, receipt and invoice capacity.</p></>}
      {type === 'dispute' && <label>Invoice line<select key={invoice} name="line" required>
        {invoices.find(doc => doc.id === invoice)?.lines.map(line => <option key={line.id} value={line.id}>{line.id} · {line.description}</option>)}
      </select></label>}
      {type === 'credit' && <><label>Credit note ID<input name="credit" required maxLength={40} placeholder="CN-11" /></label>
        <div className="notice">This proposes a full reversal of the referenced authorization. The buyer must countersign it.</div></>}
      {(type === 'credit' || type === 'dispute') && <label>Public reason<textarea name="reason" required maxLength={240} rows={3} /></label>}
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <button className="button button-primary" type="submit">Review transaction <ArrowRight size={16} /></button>
    </form>
  </Modal>;
}

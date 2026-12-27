import { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowLeftRight, ArrowRight, BookOpen, ChevronDown, CircleAlert,
  ExternalLink, FileStack, GitMerge, LayoutGrid, Menu, Radio, RefreshCw, ShieldCheck,
  Upload, Users, Wallet, X,
} from 'lucide-react';
import type { TrackedStatus } from '@genlayer/transaction-kit';
import { Brand } from './Graphics';
import { Import, Inspect, Modal, OperationForm, type FormType } from './Dialogs';
import {
  AuthorizationHistory, DeveloperGuide, DocumentLibrary, Empty, EvidenceCards, Exceptions,
  Journal, Mapping, OverviewHero, Participants, Pill, Replay, ScopeMetrics,
} from './WorkspaceViews';
import {
  connect, contractAddress, directory, endpoint, explainError, explorer, isAddress, network, networkHint,
  pendingSubmission, quoteLife, quoteWrite, readWorkspace, submitQuote, switchNetwork, trackSubmission,
  type Quote, type Submission,
} from './network';
import { identifier } from './import';
import {
  docRoles, documents, short, type Address, type Document, type Kind,
  type Operation, type Trace, type Workspace,
} from './protocol';
import caption from './reviewer/caption.json';
import goods from './reviewer/goods.json';

const traces: Record<string, Trace> = { caption: caption as Trace, goods: goods as Trace };
const routes = [
  { id: 'overview', title: 'Overview', icon: LayoutGrid },
  { id: 'documents', title: 'Documents', icon: FileStack },
  { id: 'reconciliation', title: 'Reconciliation', icon: GitMerge },
  { id: 'exceptions', title: 'Exceptions', icon: CircleAlert },
  { id: 'authorizations', title: 'Authorizations', icon: ShieldCheck },
  { id: 'participants', title: 'Participants', icon: Users },
  { id: 'activity', title: 'Activity', icon: Activity },
  { id: 'developer', title: 'Developer guide', icon: BookOpen },
] as const;
type Page = typeof routes[number]['id'];
type Dialog = 'workspace' | 'wallet' | 'inspect' | 'import' | 'form' | 'transaction' | null;
type TxState = { title: string; text: string; error?: string; quote?: Quote; submission?: Submission; status?: TrackedStatus };

export default function App() {
  const [page, setPage] = useState<Page>('overview');
  const [menu, setMenu] = useState(false);
  const [scenario, setScenario] = useState('caption');
  const [step, setStep] = useState(traces.caption.initial);
  const [mode, setMode] = useState<'review' | 'live'>('review');
  const [selectedInvoice, setSelectedInvoice] = useState('');
  const [openDecision, setOpenDecision] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [doc, setDoc] = useState<Document>();
  const [importKind, setImportKind] = useState<Kind>('order');
  const [form, setForm] = useState<FormType>('create');
  const [refAuthorization, setRefAuthorization] = useState<string>();
  const [live, setLive] = useState<Workspace | null>(null);
  const [directoryIds, setDirectoryIds] = useState<string[]>([]);
  const [directoryOffset, setDirectoryOffset] = useState(0);
  const [workspaceId, setWorkspaceId] = useState('');
  const [account, setAccount] = useState<Address | null>(null);
  const [error, setError] = useState('');
  const [networkError, setNetworkError] = useState('');
  const [pending, setPending] = useState<Submission | null>(() => pendingSubmission());
  const [loading, setLoading] = useState(false);
  const [tx, setTx] = useState<TxState>();
  const busy = useRef(false);
  const tracking = useRef<Address | null>(null);
  const walletVersion = useRef(0);
  const trace = traces[scenario];
  const stage = trace.stages[step];
  const review = mode === 'review';
  const state = review ? stage.state : live;
  const invoiceDocs = state ? documents(state, 'invoice') : [];
  const invoice = invoiceDocs.find(doc => doc.id === (review ? stage.invoice : selectedInvoice)) ?? invoiceDocs[0];
  const policy = state?.policies.at(-1);
  const liveAccount = review ? null : account;
  const mayReconcile = !!liveAccount && (policy?.roles.buyer === liveAccount || policy?.roles.supplier === liveAccount);
  const allDecisions = state ? Object.values(state.decisions).sort((a,b) => b.version - a.version) : [];
  const decision = review ? stage.request ? state?.decisions[stage.request] : undefined
    : allDecisions.find(item => item.request === openDecision) ?? allDecisions.find(item => item.invoiceDigest === invoice?.digest);
  const orderDocs = state ? documents(state, 'order') : [];
  const order = orderDocs.find(doc => doc.id === invoice?.orderId) ?? orderDocs[0];
  const receiptDocs = state ? documents(state, 'receipt').filter(doc => doc.orderId === order?.id) : [];
  const visible = [...(order ? [order] : []), ...receiptDocs, ...(invoice ? [invoice] : [])];
  const currentRoute = routes.find(route => route.id === page)!;

  useEffect(() => {
    const provider = window.ethereum;
    if (!provider?.on) return;
    const changed = (value: unknown) => {
      walletVersion.current++;
      setAccount(previous => previous && Array.isArray(value) && isAddress(value[0]) ? value[0].toLowerCase() as Address : null);
      setTx(previous => previous?.quote ? { ...previous, quote: undefined, error: 'Wallet account or network changed. Request a new quote.' } : previous);
    };
    const chainChanged = () => {
      walletVersion.current++;
      setTx(previous => previous?.quote ? { ...previous, quote: undefined, error: 'Wallet network changed. Request a new quote.' } : previous);
    };
    provider.on('accountsChanged', changed);
    provider.on('chainChanged', chainChanged);
    provider.on('disconnect', changed);
    return () => {
      provider.removeListener?.('accountsChanged', changed);
      provider.removeListener?.('chainChanged', chainChanged);
      provider.removeListener?.('disconnect', changed);
    };
  }, []);

  useEffect(() => {
    if (!tx?.quote) return;
    const quote = tx.quote;
    const expiry = window.setTimeout(() => {
      setTx(previous => previous?.quote === quote ? { ...previous, quote: undefined,
        error: 'The fee quote expired. Request a new quote before signing.' } : previous);
    }, Math.max(0, quote.createdAt + quoteLife - Date.now()));
    return () => window.clearTimeout(expiry);
  }, [tx?.quote]);

  function navigate(next: Page) {
    setPage(next); setMenu(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function close() { if (!busy.current) { setDialog(null); setError(''); } }
  function show(next: Dialog) { setError(''); setDialog(next); }
  function inspect(document: Document) { setDoc(document); show('inspect'); }
  function startImport(kind: Kind) { setImportKind(kind); show('import'); }
  function startForm(type: FormType, authorization?: string) { setForm(type); setRefAuthorization(authorization); show('form'); }

  function selectScenario(next: string) {
    setScenario(next); setStep(traces[next].initial); setMode('review'); setDialog(null); navigate('overview');
  }

  async function listLive(offset: number) {
    setLoading(true);
    setNetworkError('');
    try { setDirectoryIds(await directory(offset)); setDirectoryOffset(offset); }
    catch (error) { setDirectoryIds([]); setNetworkError(explainError(error)); }
    finally { setLoading(false); }
  }
  async function openWorkspace(value: string) {
    setLoading(true); setNetworkError('');
    try {
      const key = identifier(value.trim(), 'Workspace ID');
      await directory();
      const next = await readWorkspace(key);
      setLive(next); setSelectedInvoice(''); setOpenDecision(''); setMode('live'); setDialog(null); navigate('overview');
    } catch (error) { setNetworkError(explainError(error)); }
    finally { setLoading(false); }
  }
  async function refreshWorkspace() {
    if (!live) return;
    setLoading(true); setNetworkError('');
    try { await directory(); setLive(await readWorkspace(live.id)); }
    catch (error) { setNetworkError(explainError(error)); }
    finally { setLoading(false); }
  }

  async function run(operation: Operation) {
    if (busy.current) return;
    setDialog('transaction');
    if (!account || !contractAddress) {
      setTx({ title: operation.title, text: 'Quote unavailable', error: 'Connect a test wallet and configure the live deployment.' });
      return;
    }
    if (pending || pendingSubmission()) {
      setTx({ title: operation.title, text: 'A transaction already exists', error: 'Track the outstanding transaction in Activity before submitting another write.' });
      return;
    }
    busy.current = true;
    const walletAtStart = walletVersion.current;
    setTx({ title: operation.title, text: 'Checking deployment and quoting live fees…' });
    try {
      const quote = await quoteWrite(account, operation, String(operation.args[0]));
      if (walletAtStart !== walletVersion.current) throw new Error('Wallet changed while quoting. Request a new quote.');
      setTx({ title: operation.title, text: 'Live fee quote verified', quote });
    } catch (error) { setTx({ title: operation.title, text: 'Quote unavailable', error: explainError(error) }); }
    finally { busy.current = false; }
  }

  async function track(submission: Submission) {
    if (tracking.current === submission.hash) return;
    tracking.current = submission.hash;
    setTx({ title: submission.operation.title, text: 'Tracking consensus and finalized readback…', submission });
    try {
      const next = await trackSubmission(submission, status => setTx(previous => previous ? { ...previous, status } : previous));
      setLive(next); setMode('live'); setPending(null);
      if (submission.operation.method === 'reconcile') {
        const record = next.decisions[submission.subject];
        if (record) { setOpenDecision(record.request); setSelectedInvoice(record.invoiceId); }
        navigate('reconciliation');
      } else if (submission.operation.method === 'create_workspace') navigate('participants');
      setTx(previous => ({ ...previous!, text: 'Execution succeeded and finalized journal verified' }));
    } catch (error) {
      setPending(pendingSubmission());
      setTx(previous => ({ ...previous!, text: 'Transaction outcome needs attention', error: explainError(error) }));
    } finally {
      tracking.current = null;
    }
  }

  async function sign() {
    if (!tx?.quote || busy.current) return;
    const quote = tx.quote;
    busy.current = true;
    setTx({ title: tx.title, text: 'Confirm the write in your wallet…' });
    try {
      const submission = await submitQuote(quote);
      setPending(submission);
      // Tracking can continue with the modal closed. A pending hash gates another write.
      busy.current = false;
      await track(submission);
    } catch (error) { setTx({ title: tx.title, text: 'Write was not confirmed', error: explainError(error) }); }
    finally { busy.current = false; }
  }

  const heading = page === 'reconciliation' ? 'Line reconciliation' : currentRoute.title;
  return <div className="app">
    <a className="skip-link" href="#content">Skip to workspace content</a>
    {menu && <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setMenu(false)} />}
    <aside className={'sidebar' + (menu ? ' sidebar-open' : '')} aria-label="Main navigation">
      <button className="brand-button" onClick={() => navigate('overview')} aria-label="LineQuorum overview"><Brand /></button>
      <button className="workspace-switch" onClick={() => show('workspace')}>
        <span className="workspace-initial">{state?.title.slice(0, 1) ?? 'L'}</span>
        <span><strong>{state?.title ?? 'Workspaces'}</strong><small>{review ? 'Reviewer workspace' : 'Live workspace'}</small></span>
        <ChevronDown size={15} />
      </button>
      <div className="nav-group"><span>WORKSPACE</span>
        <nav>{routes.slice(0, 7).map(route => <button key={route.id} className={route.id === page ? 'nav-active' : ''}
          aria-current={route.id === page ? 'page' : undefined} onClick={() => navigate(route.id)}><route.icon size={18} />{route.title}</button>)}</nav>
      </div>
      <div className="sidebar-bottom">
        <nav><button aria-current={page === 'developer' ? 'page' : undefined} className={page === 'developer' ? 'nav-active' : ''}
          onClick={() => navigate('developer')}><BookOpen size={18} />Developer guide<ArrowDownRight size={14} /></button></nav>
        <div className="powered"><span className="network-dot" /> Built on GenLayer</div>
      </div>
    </aside>
    <div className="shell">
      <header className="topbar">
        <div className="breadcrumbs"><button className="icon-button menu-button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Toggle navigation">{menu ? <X size={21} /> : <Menu size={21} />}</button>
          <span>Workspace</span><span className="slash">/</span><strong>{currentRoute.title}</strong>
        </div>
        <div className="topbar-actions">
          <button className="mode-button" onClick={() => show('workspace')}><span />{review ? 'Reviewer mode' : network.label}</button>
          <button className="button wallet-button" aria-label={account ? 'Connected wallet' : 'Connect wallet'} onClick={() => show('wallet')}><Wallet size={17} /><span>{account ? short(account, 6) : 'Connect wallet'}</span></button>
        </div>
      </header>
      <main id="content" className="content" tabIndex={-1}>
        {networkError && !review && <div className="notice notice-error" role="alert">{networkError}</div>}
        {page !== 'overview' && <div className="page-heading"><div><div className="eyebrow">{state?.title ?? 'LineQuorum'}</div><h1>{heading}</h1></div>
          {page === 'reconciliation' && mayReconcile && invoice && <button className="button button-primary" onClick={() => startForm('reconcile')}>Evaluate invoice <ArrowRight size={16} /></button>}
          {page === 'documents' && <button className="button" onClick={() => startImport('order')}><Upload size={16} /> Import document</button>}
        </div>}
        {page === 'developer' && <DeveloperGuide source={review ? trace.sourceSha256 : undefined} onInspect={() => startImport('order')} />}
        {page !== 'developer' && !state && <Empty title="Open a commercial workspace"><button className="button" onClick={() => show('workspace')}>Select workspace</button></Empty>}
        {state && page === 'overview' && <>
          <OverviewHero state={state} review={review} onOpen={() => navigate('reconciliation')} />
          <div className="overview-heading"><div><h2>Reconciliation overview</h2><p>{invoice ? invoice.id + ' · ' + (order?.id ?? 'No order') : state.id}</p></div>
            {review ? <Pill tone="amber">Synthetic inputs · mocked model</Pill> :
              <button className="button button-small" onClick={refreshWorkspace} disabled={loading}><RefreshCw size={15} />Refresh finalized state</button>}
          </div>
          <ScopeMetrics state={state} visible={visible} />
          <div className="section-heading"><div><h2>Source documents</h2><p>Records from the buyer, receiving party and supplier.</p></div>
            <button className="text-button" onClick={() => navigate('documents')}>View documents <ArrowRight size={16} /></button></div>
          <EvidenceCards state={state} visible={visible} onInspect={inspect} />
          {review && <Replay stages={trace.stages} index={step} onChange={setStep} />}
          <div className="section-heading"><div><h2>Latest evaluation</h2></div><button className="text-button" onClick={() => navigate('reconciliation')}>Open reconciliation <ArrowRight size={16} /></button></div>
          <Mapping key={decision?.request ?? 'overview'} state={state} decision={decision} onInspect={inspect} />
        </>}
        {state && page === 'reconciliation' && <>
          {review && <Replay stages={trace.stages} index={step} onChange={setStep} />}
          {!review && invoiceDocs.length > 0 && <div className="inline-fields"><label>Invoice<select value={invoice?.id} onChange={event => { setSelectedInvoice(event.target.value); setOpenDecision(''); }}>
            {invoiceDocs.map(doc => <option key={doc.id}>{doc.id}</option>)}</select></label>
            <label>Evaluation<select value={decision?.request ?? ''} onChange={event => setOpenDecision(event.target.value)}>
              <option value="">Latest matching revision</option>
              {allDecisions.filter(item => item.invoiceId === invoice?.id).map(item => <option key={item.request} value={item.request}>{item.request} · rev {item.invoiceRevision}</option>)}
            </select></label></div>}
          <ScopeMetrics state={state} visible={visible} />
          <Mapping key={decision?.request ?? 'mapping'} state={state} decision={decision} onInspect={inspect} />
        </>}
        {state && page === 'documents' && <DocumentLibrary state={state} editable onImport={startImport} onInspect={inspect} />}
        {state && page === 'participants' && <Participants state={state} account={liveAccount} run={run} onPropose={() => startForm('policy')} />}
        {state && page === 'exceptions' && <Exceptions state={state} account={liveAccount} onDispute={() => startForm('dispute')} run={run} />}
        {state && page === 'authorizations' && <AuthorizationHistory state={state} account={liveAccount} onCredit={id => startForm('credit', id)} run={run} />}
        {page === 'activity' && <>
          {pending && <div className="notice activity-progress"><Radio size={18} /><span>Awaiting transaction verification <code>{short(pending.hash, 12)}</code></span>
            <button className="button button-small" onClick={() => { show('transaction'); void track(pending); }}>Track transaction</button></div>}
          {tx?.submission && !pending && <button className="button button-small activity-progress" onClick={() => show('transaction')}>View latest transaction outcome</button>}
          {state && <Journal events={state.events} />}
        </>}
        <footer className="footer"><Brand small /><span>{review ? 'Reviewer trace · GenLayer direct mode' : 'Finalized GenLayer contract readback'}</span>
          <button className="text-button" onClick={() => navigate('developer')}>Integration guide <ArrowRight size={14} /></button></footer>
      </main>
    </div>

    {dialog === 'workspace' && <Modal title="Switch workspace" close={close}>
      <div className="stack workspace-options">
        <section><h3>Wallet-free reviewer scenarios</h3><p>Synthetic commercial records executed in GenLayer direct mode with mocked model responses.</p>
          {Object.entries(traces).map(([key, trace]) => <button className="workspace-option" key={key} onClick={() => selectScenario(key)}>
            <span><strong>{trace.stages[0].state.title}</strong><small>{key === 'caption' ? 'Services and partial acknowledgment' : 'Goods and identifier conflicts'}</small></span><ArrowRight size={18} />
          </button>)}</section>
        <section><h3>Live workspaces <Pill tone={contractAddress ? 'green' : 'amber'}>{contractAddress ? network.label : 'Unavailable'}</Pill></h3>
          {!contractAddress ? <div className="notice">{networkHint}</div> : <>
            <div className="card-actions"><button className="button button-small" disabled={loading} onClick={() => listLive(0)}><RefreshCw size={14} /> Load directory</button>
              {account && <button className="button button-small" onClick={() => startForm('create')}>Create workspace</button>}</div>
            <form className="inline-fields" onSubmit={event => { event.preventDefault(); void openWorkspace(workspaceId); }}>
              <label>Workspace ID<input value={workspaceId} onChange={event => setWorkspaceId(event.target.value)} required /></label>
              <button className="button button-small" disabled={loading}>Open workspace</button>
            </form>
            {directoryIds.map(id => <button className="workspace-option" key={id} disabled={loading} onClick={() => openWorkspace(id)}>{id}<ArrowDownRight size={16} /></button>)}
            {directoryOffset > 0 && <button className="text-button" onClick={() => listLive(directoryOffset - 25)}>Previous page</button>}
            {directoryIds.length === 25 && <button className="text-button" onClick={() => listLive(directoryOffset + 25)}>Next page</button>}
            {loading && <p role="status">Reading finalized state…</p>}
            {networkError && <div className="notice notice-error" role="alert">{networkError}</div>}
          </>}
        </section>
      </div>
    </Modal>}
    {dialog === 'wallet' && <Modal title="Test wallet" close={close}>
      <div className="stack">
        <p className="muted">Use a dedicated test wallet for commercial writes. Wallet-free review is available from the workspace selector.</p>
        {account && <div className="notice notice-good"><Wallet size={17} /><code>{account}</code></div>}
        <div className="card-actions">
          <button className="button button-primary" disabled={loading} onClick={async () => {
            setLoading(true); setError('');
            try { setAccount(await connect()); }
            catch (error) { setError(explainError(error)); }
            finally { setLoading(false); }
          }}>{account ? 'Choose account' : 'Request wallet connection'}</button>
          {account && contractAddress && <button className="button" onClick={async () => {
            setError('');
            try { await switchNetwork(); } catch (error) { setError(explainError(error)); }
          }}>Switch to {network.label}</button>}
          {account && <button className="text-button" onClick={() => setAccount(null)}>Disconnect from app</button>}
        </div>
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        {contractAddress && <p className="muted">Intelligent Contract endpoint <code>{endpoint}</code></p>}
      </div>
    </Modal>}
    {dialog === 'inspect' && doc && <Inspect document={doc} close={close} />}
    {dialog === 'import' && <Import key={importKind} kind={importKind} close={close} onKind={setImportKind}
      canRegister={!!liveAccount && policy?.roles[docRoles[importKind]] === liveAccount}
      onRegister={record => state && run({ method: 'register_document', title: 'Register ' + importKind,
        subject: record.id + '/' + record.revision, args: [state.id, state.version, importKind, JSON.stringify(record)] })} />}
    {dialog === 'form' && <OperationForm type={form} state={form === 'create' ? null : state} account={account}
      selectedInvoice={invoice?.id} authorization={refAuthorization} close={close} onRun={run} />}
    {dialog === 'transaction' && tx && <Modal title={tx.title} close={close}>
      <div className="stack">
        <div className="notice" role="status"><Activity size={17} />{tx.text}</div>
        {tx.quote && <>
          <dl className="metadata quote-fields"><dt>Network</dt><dd>{network.label} · chain {network.chainId}</dd>
            <dt>Contract</dt><dd><code>{contractAddress}</code></dd><dt>Account</dt><dd><code>{tx.quote.account}</code></dd>
            <dt>Consensus deposit</dt><dd><strong>{gen(tx.quote.fee.feeValue)} GEN</strong></dd>
            <dt>Sent application value</dt><dd>0 GEN</dd><dt>Allocation basis</dt><dd>{tx.quote.fee.source === 'developer' ? 'Measured method profile' : 'Live network preset'}</dd>
            <dt>Expiry</dt><dd>90 seconds from quote</dd></dl>
          <p className="muted">Unused consensus budget is refundable. The wallet may also quote network gas.</p>
          <button className="button button-primary" onClick={sign}>Confirm in wallet <ArrowRight size={16} /></button>
        </>}
        {tx.submission && <div className="tx-detail">
          <div><strong>GenLayer transaction</strong><code>{tx.submission.hash}</code></div>
          {tx.status && <div><strong>Consensus</strong><Pill>{tx.status.statusName ?? tx.status.phase}</Pill>
            {tx.status.executionResultName && <Pill tone={tx.status.successful ? 'green' : 'neutral'}>{tx.status.executionResultName}</Pill>}</div>}
          {tx.submission.evmHash && explorer && <a className="text-button" href={explorer + '/tx/' + tx.submission.evmHash} target="_blank" rel="noreferrer">View settlement transaction <ExternalLink size={14} /></a>}
        </div>}
        {tx.error && <div className="notice notice-error" role="alert">{tx.error}</div>}
      </div>
    </Modal>}
  </div>;
}

function gen(wei: bigint) {
  const digits = wei.toString().padStart(19, '0');
  const fraction = digits.slice(-18).replace(/0+$/, '');
  return digits.slice(0, -18) + (fraction ? '.' + fraction : '');
}

import type { FeeSuggestions, PolicyQuote, SubmitInput, TrackedStatus } from '@genlayer/transaction-kit';
import type { Address, Operation, Workspace } from './protocol';

export type Provider = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
};
declare global { interface Window { ethereum?: Provider } }

const testnetExplorer = 'https://scan.testnet-chain.genlayer.com';
const testnetWalletRpc = 'https://rpc.testnet-chain.genlayer.com';
const networks = {
  bradbury: { preset: 'testnetBradbury', label: 'Bradbury', chainId: 4221,
    endpoint: 'https://rpc.bradbury.genlayer.com', explorer: testnetExplorer,
    manager: '0x0192c6c9482251790965b7136352b26234d81d79', walletRpc: testnetWalletRpc },
  clarke: { preset: 'testnetClarke', label: 'Clarke', chainId: 4221,
    endpoint: 'https://rpc.clarke.genlayer.com', explorer: testnetExplorer,
    manager: '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e', walletRpc: testnetWalletRpc },
  studionet: { preset: 'studionet', label: 'Studionet', chainId: 61999,
    endpoint: 'https://studio.genlayer.com/api', explorer: 'https://genlayer-explorer.vercel.app',
    manager: '0x0000000000000000000000000000000000000001', walletRpc: 'https://studio.genlayer.com/api' },
} as const;
const name = import.meta.env.VITE_LINEQUORUM_NETWORK || 'bradbury';
export const networkKey = Object.hasOwn(networks, name) ? name as keyof typeof networks : null;
export const network = networkKey ? networks[networkKey] : networks.bradbury;
export const { endpoint, explorer } = network;
function rpcTransport() {
  return networkKey === 'studionet' ? endpoint : new URL('/protocol-rpc/' + networkKey, window.location.origin).href;
}
const configuredAddress: unknown = import.meta.env.VITE_LINEQUORUM_CONTRACT_ADDRESS;
export function isAddress(value: unknown): value is Address {
  return typeof value === 'string' && /^0x[0-9a-f]{40}$/i.test(value) && !/^0x0{40}$/i.test(value);
}
export const contractAddress = networkKey && isAddress(configuredAddress) ? configuredAddress : null;
export const networkHint = !networkKey ? 'The configured network is unsupported.' :
  'A LineQuorum contract address is required to open live workspaces.';
async function loadSdk() {
  const [sdk, chains, types] = await Promise.all([
    import('genlayer-js'), import('genlayer-js/chains'), import('genlayer-js/types'),
  ]);
  const preset = chains[network.preset];
  if (preset.id !== network.chainId || preset.rpcUrls.default.http[0] !== endpoint || !preset.consensusMainContract) {
    throw new Error('The pinned SDK network preset does not match the verified deployment.');
  }
  const chain = { ...preset, rpcUrls: { ...preset.rpcUrls, default: { http: [rpcTransport()] } } };
  return { client: sdk.createClient({ chain }), chain, consensus: preset.consensusMainContract.address,
    readOptions: { transactionHashVariant: types.TransactionHashVariant.LATEST_FINAL } };
}
let sdkPromise: ReturnType<typeof loadSdk> | undefined;
function getSdk() { return sdkPromise ??= loadSdk(); }
const hexChain = '0x' + network.chainId.toString(16);
const testnetGenesis = '0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4';
export const quoteLife = 90_000;
const storageKey = 'linequorum.pending.' + network.label + '.' + contractAddress;

export type Quote = {
  createdAt: number; fingerprint: string; fee: PolicyQuote; operation: Operation; account: Address;
  context: string; nextVersion: number; subject: string;
};
export type Submission = {
  hash: Address; evmHash?: Address; operation: Pick<Operation, 'method' | 'title'>;
  subject: string; context: string; nextVersion: number; account: Address;
};

function target(): Address {
  if (!contractAddress) throw new Error(networkHint);
  return contractAddress;
}
function same(a: string, b: string) { return a.toLowerCase() === b.toLowerCase(); }

async function rpc(method: string, params: unknown[]) {
  const response = await fetch(rpcTransport(), { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(12000) });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error(result.error?.message || 'GenLayer RPC is unavailable.');
  return result.result;
}
async function verifyDeployment() {
  const { client, readOptions, consensus, chain: preset } = await getSdk();
  const [chain, manager, genesis, marker] = await Promise.all([
    rpc('eth_chainId', []),
    rpc('eth_call', [{ to: consensus, data: '0x5492f302' }, 'latest']),
    rpc('eth_getBlockByNumber', ['0x0', false]),
    client.readContract({ address: target(), functionName: 'get_protocol', ...readOptions }),
  ]);
  if (chain !== hexChain || typeof manager !== 'string' || '0x' + manager.slice(-40).toLowerCase() !== network.manager ||
    (!preset.isStudio && genesis?.hash !== testnetGenesis)) {
    throw new Error('RPC chain or consensus deployment identity did not match.');
  }
  if (marker !== 'linequorum/1') throw new Error('The configured contract did not report LineQuorum v1.');
}

export async function readWorkspace(id: string): Promise<Workspace> {
  const { client, readOptions } = await getSdk();
  const result = await client.readContract({ address: target(), functionName: 'get_workspace', args: [id], ...readOptions });
  if (typeof result !== 'string') throw new Error('Unexpected workspace response.');
  const state = JSON.parse(result) as Workspace;
  if (state.id !== id.toUpperCase() || !Number.isSafeInteger(state.version) || !Array.isArray(state.events)) {
    throw new Error('Workspace readback did not match the request.');
  }
  return state;
}
export async function directory(offset = 0) {
  await verifyDeployment();
  const { client, readOptions } = await getSdk();
  const result = await client.readContract({ address: target(), functionName: 'list_workspaces', args: [offset, 25], ...readOptions });
  if (!Array.isArray(result) || !result.every(id => typeof id === 'string')) throw new Error('Unexpected workspace directory.');
  return result as string[];
}

export async function connect(provider = window.ethereum) {
  if (!provider) throw new Error('An injected browser wallet is required for live writes.');
  const result = await provider.request({ method: 'eth_requestAccounts' });
  if (!Array.isArray(result) || !isAddress(result[0])) throw new Error('Choose a test wallet account to continue.');
  return result[0].toLowerCase() as Address;
}
function failureCode(error: unknown) { return error && typeof error === 'object' && 'code' in error ? error.code : undefined; }

export async function switchNetwork(provider = window.ethereum) {
  if (!provider) throw new Error('Connect a test wallet first.');
  const { chain } = await getSdk();
  try {
    await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hexChain }] });
  } catch (error) {
    if (failureCode(error) !== 4902) throw error;
    await provider.request({ method: 'wallet_addEthereumChain', params: [{
      chainId: hexChain, chainName: chain.name, nativeCurrency: chain.nativeCurrency,
      rpcUrls: [network.walletRpc], blockExplorerUrls: explorer ? [explorer] : [],
    }] });
  }
}

async function checkWallet(account: Address, provider = window.ethereum) {
  if (!provider) throw new Error('Connect a test wallet first.');
  const [current, chain] = await Promise.all([
    provider.request({ method: 'eth_accounts' }), provider.request({ method: 'eth_chainId' }),
  ]);
  if (!Array.isArray(current) || !isAddress(current[0]) || !same(account, current[0])) throw new Error('The wallet account changed. Connect it again.');
  if (chain !== hexChain) throw new Error('Switch your wallet to ' + network.label + ' to continue.');
  const { chain: preset, consensus } = await getSdk();
  if (!preset.isStudio) {
    const walletManager = await provider.request({ method: 'eth_call', params: [
      { to: consensus, data: '0x5492f302' }, 'latest',
    ] });
    if (typeof walletManager !== 'string' || '0x' + walletManager.slice(-40).toLowerCase() !== network.manager) {
      throw new Error('The wallet RPC points to a different consensus deployment.');
    }
  }
  return provider;
}

const profiles = import.meta.glob<{ default: FeeSuggestions & { addressManager: string; contract: Address } }>('./profiles/*.json');
async function kitFor(provider: Provider, account: Address) {
  const loadProfile = profiles['./profiles/' + networkKey + '.json'];
  const profile = loadProfile ? (await loadProfile()).default : undefined;
  const suggestions = profile && contractAddress && isAddress(profile.contract) && same(profile.contract, contractAddress)
    && profile.addressManager?.toLowerCase() === network.manager ? profile : undefined;
  // The Kit pins the v2 RC ABI types internally. The caller supplies the current v2 network preset,
  // including its current consensus contracts, and verifies identity before any signature.
  const [{ createTransactionKit }, { chain }] = await Promise.all([import('@genlayer/transaction-kit'), getSdk()]);
  type KitChain = Parameters<typeof createTransactionKit>[0]['chain'];
  return createTransactionKit({ chain: chain as unknown as KitChain, provider, account, suggestions });
}
function transaction(operation: Operation): SubmitInput {
  return { kind: 'write', address: target(), method: operation.method, args: operation.args };
}
async function checkState(operation: Operation, context: string) {
  if (operation.method === 'create_workspace') return;
  const latest = await readWorkspace(context);
  if (latest.version !== operation.args[1]) throw new Error('Workspace changed. Refresh finalized state before requesting a new quote.');
}
function approvedQuote(quote: PolicyQuote) {
  if (quote.verification.status !== 'verified') throw new Error('The live fee policy could not be verified. Request a new quote.');
  if (quote.userValue !== 0n) throw new Error('LineQuorum actions must send zero application value.');
}
async function checkFunds(account: Address, fee: PolicyQuote) {
  const { client, chain } = await getSdk();
  if (!chain.isStudio && await client.getBalance({ address: account }) < fee.total) {
    throw new Error('The test wallet has insufficient funds for the consensus deposit.');
  }
}

export async function quoteWrite(account: Address, operation: Operation, context: string): Promise<Quote> {
  const [provider] = await Promise.all([checkWallet(account), verifyDeployment(), checkState(operation, context)]);
  const kit = await kitFor(provider, account);
  const tx = transaction(operation);
  const fee = await kit.estimate({ preset: 'low' }, tx);
  approvedQuote(fee);
  await checkFunds(account, fee);
  const fingerprint = kit.verification(fee, tx).feeConfigHash;
  return { createdAt: Date.now(), fingerprint, fee, operation, account, context,
    nextVersion: operation.method === 'create_workspace' ? 1 : Number(operation.args[1]) + 1, subject: operation.subject };
}
function writePending(submission: Submission | null) {
  try {
    if (submission) localStorage.setItem(storageKey, JSON.stringify(submission));
    else localStorage.removeItem(storageKey);
  } catch { /* Transaction tracking still works in the current tab. */ }
}
export function pendingSubmission(): Submission | null {
  try {
    const pending = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Submission | null;
    return pending && /^0x[0-9a-f]{64}$/i.test(pending.hash) && isAddress(pending.account) ? pending : null;
  } catch { return null; }
}

async function send(quote: Quote): Promise<Submission> {
  if (pendingSubmission()) throw new Error('A previous transaction is still being tracked.');
  if (Date.now() - quote.createdAt >= quoteLife) throw new Error('The fee quote expired. Request a new quote.');
  const { account, operation, context, nextVersion, subject } = quote;
  const [provider] = await Promise.all([checkWallet(account), verifyDeployment(), checkState(operation, context)]);
  const kit = await kitFor(provider, account);
  const tx = transaction(operation);
  const fresh = await kit.estimate({ preset: 'low' }, tx);
  approvedQuote(fresh);
  if (Date.now() - quote.createdAt >= quoteLife || fresh.total !== quote.fee.total ||
    kit.verification(fresh, tx).feeConfigHash !== quote.fingerprint) {
    throw new Error('The fee quote changed. Review a new quote before signing.');
  }
  await checkWallet(account, provider);
  await checkFunds(account, fresh);
  const { genlayerTxId, evmTxHash } = await kit.submit(fresh, tx);
  const submission = { hash: genlayerTxId, evmHash: evmTxHash, operation: { method: operation.method, title: operation.title },
    subject, context, nextVersion, account };
  writePending(submission);
  return submission;
}
export async function submitQuote(quote: Quote) {
  if (!navigator.locks) return send(quote);
  return navigator.locks.request(storageKey, { ifAvailable: true }, lock => {
    if (!lock) throw new Error('A LineQuorum write is already open in another tab.');
    return send(quote);
  });
}

export function requireSuccessfulFinality(status: TrackedStatus) {
  if (status.phase !== 'finalized' || status.successful !== true ||
    status.executionResultName?.toUpperCase() !== 'FINISHED_WITH_RETURN') {
    throw new Error('Execution result: ' + (status.executionResultName ?? status.statusName ?? 'unverified') + '.');
  }
}
export async function trackSubmission(submission: Submission, onUpdate: (status: TrackedStatus) => void) {
  const readOnly: Provider = { request: async () => { throw new Error('Tracking cannot use the wallet.'); } };
  const kit = await kitFor(readOnly, submission.account);
  const final = await kit.track(submission.hash, status => {
    onUpdate(status);
    if (status.statusName === 'CANCELED') {
      writePending(null);
      throw new Error('The GenLayer transaction was cancelled.');
    }
  }, { until: 'finalized' });
  if (final.phase === 'finalized' && final.successful === false) writePending(null);
  requireSuccessfulFinality(final);
  const state = await readWorkspace(submission.context);
  const event = state.events.find(item => item.version === submission.nextVersion);
  // Policy proposals have a contract-derived digest; the version, signed actor and method bind their readback.
  if (!event || event.kind !== submission.operation.method || !same(event.actor, submission.account) ||
    (submission.operation.method !== 'propose_policy' && event.subject !== submission.subject)) {
    throw new Error('Execution succeeded but the expected finalized journal entry is unavailable. Retry readback.');
  }
  writePending(null);
  return state;
}

export function explainError(error: unknown) {
  const code = failureCode(error);
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : 'Wallet or network request failed.';
  if (code === 4001 || /user rejected|user denied|rejected the request/i.test(message)) return 'Wallet confirmation was cancelled.';
  if (code === 4900 || code === 4901) return 'The browser wallet is disconnected from the required network.';
  if (/insufficient funds|balance.*(too low|insufficient)|funds for gas/i.test(message)) return 'The test wallet has insufficient GEN for the quoted deposit and network gas.';
  return message.split('\n')[0].slice(0, 360);
}

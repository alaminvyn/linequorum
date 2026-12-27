import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient, isSuccessful } from 'genlayer-js';
import { studionet, testnetBradbury, testnetClarke } from 'genlayer-js/chains';
import { TransactionHashVariant } from 'genlayer-js/types';

const managerByNetwork = {
  bradbury: [testnetBradbury, '0x0192c6c9482251790965b7136352b26234d81d79'],
  clarke: [testnetClarke, '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e'],
  studionet: [studionet, '0x0000000000000000000000000000000000000001'],
};
const [network, address, workspace, ...hashes] = process.argv.slice(2);
if (!Object.hasOwn(managerByNetwork, network) || !/^0x[0-9a-f]{40}$/i.test(address ?? '') ||
    !/^[a-z0-9][a-z0-9_.-]{0,39}$/i.test(workspace ?? '') || hashes.some(hash => !/^0x[0-9a-f]{64}$/i.test(hash))) {
  throw new Error('Usage: node scripts/readback.mjs <bradbury|clarke|studionet> <contract> <workspace> [transaction ids...]');
}
const [chain, manager] = managerByNetwork[network];
const client = createClient({ chain });
const [chainId, consensusReply] = await Promise.all([
  client.getChainId(),
  client.call({ to: chain.consensusMainContract.address, data: '0x5492f302' }),
]);
if (chainId !== chain.id || '0x' + consensusReply.data?.slice(-40).toLowerCase() !== manager) {
  throw new Error('Intelligent Contract RPC did not identify the expected consensus deployment.');
}
const target = { address, transactionHashVariant: TransactionHashVariant.LATEST_FINAL };
const [protocol, state, deployedSource, localSource] = await Promise.all([
  client.readContract({ ...target, functionName: 'get_protocol' }),
  client.readContract({ ...target, functionName: 'get_workspace', args: [workspace.toUpperCase()] }),
  client.getContractCode(address),
  readFile(new URL('../contracts/linequorum.py', import.meta.url)),
]);
if (protocol !== 'linequorum/1') throw new Error('Unexpected contract protocol.');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const networkSourceHash = sha256(deployedSource);
const sourceHash = sha256(localSource);
if (networkSourceHash !== sourceHash) throw new Error('Deployed source differs from this workspace.');
const transactions = [];
for (const hash of hashes) {
  const receipt = await client.getTransaction({ hash });
  transactions.push({
    id: receipt.txId ?? hash, status: receipt.statusName ?? receipt.status, execution: receipt.txExecutionResultName,
    result: receipt.resultName, succeeded: receipt.statusName === 'FINALIZED' && isSuccessful(receipt) &&
      receipt.txExecutionResultName === 'FINISHED_WITH_RETURN',
  });
}
console.log(JSON.stringify({ network, chainId, manager, contract: address, protocol, sourceSha256: sourceHash,
  transactions, state: JSON.parse(state) }, null, 2));

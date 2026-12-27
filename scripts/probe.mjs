import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "genlayer-js";
import { studionet, testnetBradbury, testnetClarke } from "genlayer-js/chains";
import { createTransactionKit } from "@genlayer/transaction-kit";

const networks = { studionet, bradbury: testnetBradbury, clarke: testnetClarke };
const selected = process.argv.slice(2);
const code = await readFile(new URL("../contracts/linequorum.py", import.meta.url), "utf-8");
const encoding = process.env.LINEQUORUM_DEPLOY_DATA;
const origin = "http://127.0.0.1:5173";
const from = "0x0000000000000000000000000000000000000001";
const provider = { request: async () => { throw new Error("Unsigned probe cannot use a wallet"); } };

for (const [name, chain] of Object.entries(networks)) {
  if (selected.length && !selected.includes(name)) continue;
  const url = chain.rpcUrls.default.http[0];
  async function rpc(method, params) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.timeout(12_000),
    });
    const json = await response.json();
    return { http: response.status, cors: response.headers.get("access-control-allow-origin"),
      result: json.result, error: json.error };
  }
  const managerCall = "0x5492f302"; // getAddressManager()
  const rpcChecks = [
    ["chain", "eth_chainId", []],
    ["genesis", "eth_getBlockByNumber", ["0x0", false]],
    ["manager", "eth_call", [{ to: chain.consensusMainContract.address, data: managerCall }, "latest"]],
  ];
  if (name === "studionet") {
    rpcChecks.push(["schema", "gen_getContractSchemaForCode", ["0x" + Buffer.from(code).toString("hex")]]);
  }
  if (encoding) rpcChecks.push(["constructor", "gen_call", [{
    type: "deploy", from, to: "0x" + "0".repeat(40), data: encoding,
  }]]);
  const result = { network: name, url, checkedAt: new Date().toISOString(), consensusMain: chain.consensusMainContract.address,
    sourceSha256: createHash("sha256").update(code).digest("hex") };
  const calls = await Promise.allSettled(rpcChecks.map(([, method, params]) => rpc(method, params)));
  for (const [i, value] of calls.entries()) {
    const key = rpcChecks[i][0];
    if (value.status === "rejected") {
      result[key] = { error: String(value.reason) };
      continue;
    }
    const { result: valueResult, ...meta } = value.value;
    let summary = valueResult;
    if (key === "genesis") summary = valueResult?.hash;
    if (key === "schema" && valueResult) summary = Object.keys(valueResult.methods ?? {}).sort();
    if (key === "constructor" && typeof valueResult === "object" && valueResult) {
      summary = { data: valueResult.data, status: valueResult.status,
        runtime: valueResult.logs?.find(entry => entry.message === "logging initialized")?.version,
        runner: valueResult.logs?.find(entry => entry.runner?.startsWith("py-genlayer:"))?.runner };
    }
    result[key] = { ...meta, result: summary };
  }
  try {
    const client = createClient({ chain });
    const policy = await client.getCurrentFeePolicy();
    const kit = createTransactionKit({ chain, provider });
    const quote = await kit.estimate({ preset: "low" }, { kind: "deploy", code, args: [] });
    result.fees = { enabled: policy.enabled, wei: quote.feeValue.toString(), verification: quote.verification.status };
  } catch (error) {
    result.fees = { error: String(error).slice(0, 300) };
  }
  console.log(JSON.stringify(result));
}

import { chromium } from 'playwright';

const base = process.env.LINEQUORUM_PREVIEW_URL || 'http://127.0.0.1:4173/';
const executablePath = process.env.LINEQUORUM_CHROME;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const response = await page.goto(base);
  await page.getByRole('heading', { name: 'Caption production', exact: true }).waitFor();
  const partial = Number(await page.getByRole('meter').getAttribute('aria-valuenow'));
  const checks = await page.evaluate(async () => Promise.all([
    ['bradbury', '/protocol-rpc/bradbury', '0x107d', '0x0f4F0e05475723790E4a2ed0598370783C300926', '0x0192c6c9482251790965b7136352b26234d81d79'],
    ['clarke', '/protocol-rpc/clarke', '0x107d', '0xa44222E0beDaB12329557499ae6E555b1c9D02ee', '0xa79da7c238905fd0f10298cd579b0733ad1b1d0e'],
    ['studionet', 'https://studio.genlayer.com/api', '0xf22f', '0xb7278A61aa25c888815aFC32Ad3cC52fF24fE575', '0x0000000000000000000000000000000000000001'],
  ].map(async ([network, endpoint, expected, consensus, manager]) => {
    try {
      async function rpc(method, params) {
        const response = await fetch(endpoint, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
          signal: AbortSignal.timeout(10000),
        });
        const record = await response.json();
        if (!response.ok || record.error) throw new Error(record.error?.message ?? 'HTTP ' + response.status);
        return record.result;
      }
      const [chainId, managerWord] = await Promise.all([
        rpc('eth_chainId', []),
        rpc('eth_call', [{ to: consensus, data: '0x5492f302' }, 'latest']),
      ]);
      const addressManager = '0x' + managerWord.slice(-40).toLowerCase();
      return { network, endpoint, chainId, addressManager, passed: chainId === expected && addressManager === manager };
    } catch (error) {
      return { network, endpoint, error: error.message, passed: false };
    }
  })));
  await page.getByRole('button', { name: 'Inspect line mapping' }).click();
  await page.getByRole('heading', { name: 'Semantic line mapping' }).waitFor();
  console.log(JSON.stringify({ uri: response?.url(), http: response?.status(), partialMinutes: partial,
    mappingRendered: true, pageErrors, browserRpc: checks }, null, 2));
  if (!response?.ok() || partial !== 360 || pageErrors.length || checks.some(item => !item.passed)) {
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}

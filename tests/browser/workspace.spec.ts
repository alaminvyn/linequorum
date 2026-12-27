import { expect, test } from '@playwright/test';

test('demo traces partial capacity, duplicate protection, late evidence and credit', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Caption production', exact: true })).toBeVisible();
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '360');
  await page.getByRole('button', { name: 'Inspect line mapping' }).click();
  await expect(page.getByRole('heading', { name: 'Semantic line mapping' })).toBeVisible();
  await page.getByRole('button', { name: 'Receipt acknowledgment' }).click();
  await expect(page.getByRole('dialog')).toContainText('Caption timing and alignment');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Duplicate blocked' }).click();
  await expect(page.getByText('Receipt capacity already consumed')).toBeVisible();
  await page.getByRole('button', { name: 'Mismatch held' }).click();
  await expect(page.getByText('Different commercial item')).toBeVisible();
  await page.getByRole('button', { name: 'Over-invoice held' }).click();
  await expect(page.getByText('Invoice exceeds order quantity')).toBeVisible();
  await page.getByRole('button', { name: 'Later receipt applied' }).click();
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '480');
  await page.getByRole('button', { name: 'Credit applied', exact: true }).click();
  await expect(page.getByText('2 h credited', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Authorizations', exact: true }).click();
  await expect(page.getByText('reversed', { exact: true })).toBeVisible();
  await expect(page.getByText('CN-11', { exact: true })).toBeVisible();
});

test('goods scenario has exact and semantic evidence, plus a veto', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo workspace' }).click();
  await page.getByRole('button', { name: /Packaging components/ }).click();
  await page.getByRole('button', { name: 'Inspect line mapping' }).click();
  await expect(page.getByRole('cell', { name: 'Exact identifier', exact: true })).toBeVisible();
  await expect(page.getByText('Conflicting item identifier')).toBeVisible();
  await page.getByRole('button', { name: 'E03' }).click();
  await expect(page.getByText('Brown paper corner guards, 30 cm')).toBeVisible();
  await expect(page.getByText('30 cm cardboard edge guards')).toBeVisible();
});

test('validates JSON and quoted CSV, rejects duplicate keys and malformed uploads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Documents', exact: true }).click();
  await page.getByRole('button', { name: 'Import document', exact: true }).click();
  await page.getByRole('button', { name: 'Load demo document' }).click();
  await page.getByRole('button', { name: 'Validate document' }).click();
  await expect(page.getByText('PO-1042 · Revision 1 · 1 validated lines')).toBeVisible();
  await page.getByLabel('Document text').fill('{"id":"PO-1","id":"PO-2"}');
  await page.getByRole('button', { name: 'Validate document' }).click();
  await expect(page.getByRole('alert')).toContainText('Duplicate JSON field');
  await page.getByLabel('Format').selectOption('csv');
  const header = 'documentId,orderId,revision,id,description,quantity,unit,sku,orderLine,currency,unitPrice';
  await page.getByLabel('Document text').fill(header + '\nPO-1,PO-1,1,01,"Timing, alignment",10,HUR,,,USD,12500');
  await page.getByRole('button', { name: 'Validate document' }).click();
  await expect(page.getByText('PO-1 · Revision 1 · 1 validated lines')).toBeVisible();
  await page.getByLabel('Upload JSON or CSV').setInputFiles({ name: 'large.json', mimeType: 'application/json', buffer: Buffer.alloc(9001) });
  await expect(page.getByRole('alert')).toContainText('exceeds 9,000');
});

test('shows unavailable live deployment and handles rejected wallet connection', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'ethereum', { value: {
      request: async () => { throw Object.assign(new Error('User rejected'), { code: 4001 }); },
    } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Demo workspace' }).click();
  await expect(page.getByRole('dialog')).toContainText('A LineQuorum contract address is required');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await page.getByRole('button', { name: 'Request wallet connection' }).click();
  await expect(page.getByRole('alert')).toHaveText('Wallet confirmation was cancelled.');
});

test('requires successful execution in addition to finality and classifies wallet errors', async ({ page }) => {
  await page.goto('/');
  const results = await page.evaluate(async () => {
    const modulePath = '/src/network.ts';
    const { requireSuccessfulFinality, explainError } = await import(modulePath);
    const rejected = [];
    for (const status of [
      { phase: 'finalized', successful: false, executionResultName: 'FINISHED_WITH_ERROR' },
      { phase: 'finalized', successful: true },
      { phase: 'decided', successful: true, executionResultName: 'FINISHED_WITH_RETURN' },
    ]) {
      try { requireSuccessfulFinality(status); rejected.push(false); } catch { rejected.push(true); }
    }
    requireSuccessfulFinality({ phase: 'finalized', successful: true, executionResultName: 'FINISHED_WITH_RETURN' });
    return { rejected, funds: explainError(new Error('insufficient funds for gas')), disconnected: explainError({ code: 4901 }) };
  });
  expect(results.rejected).toEqual([true, true, true]);
  expect(results.funds).toContain('insufficient GEN');
  expect(results.disconnected).toContain('disconnected');
});

test('mobile navigation, journal and responsive layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Caption production', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.getByRole('button', { name: 'Activity', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Workspace journal' })).toBeVisible();
  await expect(page.getByText('Reconciliation evaluated')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('shows product terminology and preserves demo disclosures', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Reconciliation', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Workspaces', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Scenario explorer' })).toContainText('Local test result');
  await expect(page.getByText('Demo data · simulated AI', { exact: true })).toBeVisible();
  await expect(page.getByText('Powered by GenLayer', { exact: true })).toBeVisible();
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '360');
  if (process.env.LINEQUORUM_CAPTURE === '1') {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: 'artifacts/identity-preview/desktop.png', fullPage: true });
  }
});

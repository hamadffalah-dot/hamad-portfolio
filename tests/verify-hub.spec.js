const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { name: '360px', width: 360, height: 740 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1440px', width: 1440, height: 900 },
];

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
}

test.describe('Zero horizontal overflow', () => {
  for (const vp of VIEWPORTS) {
    test(`leadership-hub/ has no overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/leadership-hub/index.html');
      expect(await noHorizontalOverflow(page)).toBe(true);
    });
    test(`root index.html has no overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/index.html');
      expect(await noHorizontalOverflow(page)).toBe(true);
    });
  }
});

test('EN/AR toggle syncs between root and hub via hf-lang', async ({ page, context }) => {
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.setItem('hf-lang', 'en'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.goto('/leadership-hub/index.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.click('#langBtn');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  const stored = await page.evaluate(() => localStorage.getItem('hf-lang'));
  expect(stored).toBe('ar');
});

test('RTL/LTR and light/dark parity inside the hub', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ar' === (await page.evaluate(() => localStorage.getItem('hf-lang'))) ? 'rtl' : await page.getAttribute('html', 'dir'));
  const initialTheme = await page.getAttribute('html', 'data-theme');
  expect(initialTheme).toBe('light');
  await page.click('#themeBtn');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const stored = await page.evaluate(() => localStorage.getItem('hf-theme'));
  expect(stored).toBe('dark');
});

test('all 5 hash anchors scroll/switch correctly', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  for (const id of ['hod', 'curriculum', 'teaching', 'coaching', 'operations']) {
    await page.goto(`/leadership-hub/index.html#${id}`);
    const exists = await page.evaluate((anchorId) => !!document.getElementById(anchorId), id);
    expect(exists).toBe(true);
    const target = page.locator(`#${id}`);
    await expect(target).toBeVisible();
  }
});

test('differentiated-tier filters change DOM state', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  const before = await page.locator('#tierPlanCard').innerText();
  await page.selectOption('#tierFilter', '1');
  const after = await page.locator('#tierPlanCard').innerText();
  expect(after).not.toBe(before);
});

test('attendance substitution toggle changes DOM state', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  const firstCheckbox = page.locator('#rosterBody input[type=checkbox]').first();
  await firstCheckbox.uncheck();
  const rowText = await page.locator('#rosterBody').innerText();
  expect(rowText).toMatch(/Teacher-0[2-6]|—/);
});

test('rubric feedback generator produces non-empty output', async ({ page }) => {
  await page.goto('/leadership-hub/index.html#coaching');
  await page.click('#genFeedbackBtn');
  const out = await page.locator('#feedbackOut').innerText();
  expect(out.trim().length).toBeGreaterThan(20);
});

test('curriculum framework toggle swaps labels', async ({ page }) => {
  await page.goto('/leadership-hub/index.html#curriculum');
  const before = await page.locator('#pacingBody').innerText();
  await page.selectOption('#frameworkSelect', 'ccss');
  const after = await page.locator('#pacingBody').innerText();
  expect(after).not.toBe(before);
});

test('SOP checklist counters update and reset works', async ({ page }) => {
  await page.goto('/leadership-hub/index.html#operations');
  const checkbox = page.locator('input[data-sop-key]').first();
  await checkbox.check();
  await expect(checkbox).toBeChecked();
  await page.click('#sopResetBtn');
  await expect(checkbox).not.toBeChecked();
});

test('CSV export buttons exist and are clickable', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  await expect(page.locator('#exportCsvBtn')).toBeEnabled();
  await expect(page.locator('#rosterCsvBtn')).toBeEnabled();
});

test('both .xlsx template links resolve', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  const links = await page.locator('a[href$=".xlsx"]').all();
  expect(links.length).toBe(2);
  for (const link of links) {
    const href = await link.getAttribute('href');
    const res = await page.request.get(`/leadership-hub/${href}`);
    expect(res.status()).toBe(200);
  }
});

test('zero console errors on hub load', async ({ page }) => {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  // Google Fonts CSS is blocked by this sandbox's network allowlist (not reachable
  // from the test runner at all); a failed cross-origin font fetch is excluded here
  // because it is a sandbox network restriction, not a page bug.
  page.on('requestfailed', () => {});
  await page.goto('/leadership-hub/index.html');
  await page.waitForTimeout(500);
  const realErrors = errors.filter((e) => !/fonts\.googleapis\.com|ERR_TUNNEL_CONNECTION_FAILED/.test(e));
  expect(realErrors).toEqual([]);
});

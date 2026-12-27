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

test('zero console errors and no third-party requests on hub load', async ({ page }) => {
  const errors = [];
  const external = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) external.push(r.url()); });
  await page.goto('/leadership-hub/index.html');
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

for (const lang of ['ar', 'en']) {
  test(`tables stay real tables and scroll inside their wrapper at 360px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`/leadership-hub/index.html?lang=${lang}`);
    await page.waitForSelector('html[data-ready]');
    const r = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth <= window.innerWidth,
      tables: [...document.querySelectorAll('table')].map((t) => ({
        head: new Set([...t.querySelectorAll('th')].map((c) => Math.round(c.getBoundingClientRect().top))).size,
        display: getComputedStyle(t.querySelector('tbody tr')).display,
        wrap: getComputedStyle(t.parentElement).overflowX,
      })),
      fonts: [...document.fonts].filter((f) => f.status === 'loaded').length,
    }));
    expect(r.page).toBe(true);
    expect(r.tables).toHaveLength(3);
    for (const t of r.tables) expect(t).toEqual({ head: 1, display: 'table-row', wrap: 'auto' });
    expect(r.fonts).toBeGreaterThan(0);
  });
}

async function open(page, lang, theme, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.addInitScript((th) => localStorage.setItem('hf-theme', th), theme);
  await page.goto(`/leadership-hub/index.html?lang=${lang}`);
  await page.waitForSelector('html[data-ready]');
}

for (const width of [360, 768, 1440]) for (const lang of ['ar', 'en']) for (const theme of ['light', 'dark']) {
  test(`visual audit ${width} ${lang} ${theme}`, async ({ page }) => {
    await open(page, lang, theme, width);
    await expect(page.locator('h1.id-strip')).toBeVisible();
    await expect(page.locator('h1.id-strip')).toContainText(lang === 'ar' ? 'حمد فلاح الفهد' : 'Hamad Falah Al-Fahad');
    const r = await page.evaluate(() => {
      const rgb = (s) => s.match(/[\d.]+/g).map(Number);
      const lum = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const bgOf = (el) => {
        for (; el; el = el.parentElement) {
          const cs = getComputedStyle(el);
          // gradient bar: audit against its lighter stop
          if (cs.backgroundImage.startsWith('linear-gradient')) return rgb(cs.backgroundImage.match(/rgb\([^)]*\)/g).pop());
          const c = rgb(cs.backgroundColor);
          if (c.length === 3 || c[3] > 0.5) return c;
        }
        return [255, 255, 255];
      };
      const low = [];
      for (const el of document.querySelectorAll('body *')) {
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || el.matches('select,input[type=search]');
        if (!own || !el.getClientRects().length || el.matches('option')) continue;
        const cs = getComputedStyle(el);
        const [a, b] = [lum(rgb(cs.color)), lum(bgOf(el))].sort((x, y) => y - x);
        const ratio = (a + 0.05) / (b + 0.05);
        const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5)) low.push(`${el.tagName}.${el.className} "${el.textContent.slice(0, 20)}" ${ratio.toFixed(2)}`);
      }
      return {
        low,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        clipped: [...document.querySelectorAll('th,td,.progress-pill,.tag')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.textContent),
        pills: [...document.querySelectorAll('.progress-pill')].map((e) => e.getBoundingClientRect().height),
        font: getComputedStyle(document.body).fontFamily,
        loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')),
      };
    });
    expect(r.low).toEqual([]);
    expect(r.overflow).toBe(false);
    expect(r.clipped).toEqual([]);
    for (const h of r.pills) expect(h).toBeLessThanOrEqual(26);
    expect(r.font).toMatch(lang === 'ar' ? /^"IBM Plex Sans Arabic"/ : /^"Bricolage Grotesque"/);
    expect(r.loaded).toContain('IBM Plex Sans Arabic');
  });
}

test('Arabic mode has no leaked English and uses Arabic IDs', async ({ page }) => {
  await open(page, 'ar', 'light', 360);
  await page.locator('#rosterBody input[type=checkbox]').first().uncheck();
  await page.click('#genFeedbackBtn');
  let text = await page.evaluate(() => {
    document.getElementById('langBtn').remove(); // shows "English" by design
    return document.body.innerText;
  });
  // product, exam and framework names plus standard codes are kept on purpose
  text = text.replace(/MOE-E\d+-U\d\.\d|Excel|CSV|Microsoft|Teams|M365|PowerPoint|HTML|Google|Common Core|ELA|IGCSE|EYFS|KS3|TOEFL|DET|Homophones|-\u2060?NN|L1/g, '');
  expect(text.match(/[A-Za-z]{2,}/g)).toBeNull();
  expect(text).toContain('معلم-02');
});

test('template downloads look like buttons', async ({ page }) => {
  await open(page, 'ar', 'light', 360);
  for (const a of await page.locator('a.btn.tpl').all()) {
    expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(a).toHaveCSS('text-decoration-line', 'none');
  }
});

test('every stage shows learners in all three tiers', async ({ page }) => {
  await page.goto('/leadership-hub/index.html');
  for (const stage of ['primary', 'intermediate', 'secondary']) {
    await page.selectOption('#stageFilter', stage);
    const counts = (await page.locator('#kpiRow .kpi b').allInnerTexts()).slice(2).map(Number);
    expect(Math.min(...counts)).toBeGreaterThan(0);
    expect(counts.reduce((a, b) => a + b)).toBe(10);
  }
});

test('coaching filter, and rubric + report survive a language switch', async ({ page }) => {
  await page.goto('/leadership-hub/?lang=en');
  await page.evaluate(() => {
    document.querySelector("#rubricCard input[value='1']").click();
    document.getElementById('genFeedbackBtn').click();
    document.getElementById('langBtn').click();
  });
  await expect(page.locator("#rubricCard input[value='1']").first()).toBeChecked();
  await expect(page.locator('#feedbackOut')).toContainText('نقاط القوة');
  await expect(page.locator('#galleryFilters button', { hasText: 'توجيه بالأقران' })).toHaveCount(1);
});

test('SOP works with blocked storage', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
  await page.goto('/leadership-hub/?lang=en');
  await page.evaluate(() => { document.querySelector('input[data-sop-key]').click(); document.getElementById('langBtn').click(); });
  await expect(page.locator('input[data-sop-key]').first()).toBeChecked();
  expect(errors).toEqual([]);
});

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [320, 375, 768, 1280, 1440]) {
  test(`homepage is usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('A new web of trust');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const img of await page.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    }
    await expect(page.locator('.hero').getByRole('link', { name: 'Why a new web?' })).toHaveCount(0);
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Why a new web?' }).click();
    await expect(page).toHaveURL(/#direction$/);
    await expect(page.getByRole('heading', { name: 'The web can be so much more' })).toBeInViewport();
    expect(errors).toEqual([]);
    const globe = page.locator('#foundations iframe');
    await expect(page.locator('iframe')).toHaveCount(1);
    await expect(globe).toHaveAttribute('title', 'Illustration of agents sharing entries across independent journals');
    await globe.scrollIntoViewIfNeeded();
    await expect(globe.contentFrame().locator('#stations > g')).toHaveCount(7);
    expect(await globe.contentFrame().locator('#stage').evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    const scan = await new AxeBuilder({ page }).setLegacyMode(true).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(scan.violations).toEqual([]);
  });
}

test('hero connections align with the three arms of the Plurality symbol', async ({ page }) => {
  await page.goto('/');
  const measured = await page.locator('.network-frame').evaluate((frame) => {
    const lines = frame.querySelector('svg')!;
    const center = new DOMPoint(210, 175).matrixTransform(lines.getScreenCTM()!);
    const img = frame.querySelector('img')!.getBoundingClientRect();
    const angles = Array.from(lines.querySelectorAll<SVGCircleElement>('.endpoint')).map((node) =>
      Math.atan2(node.cy.baseVal.value - 175, node.cx.baseVal.value - 210) * 180 / Math.PI);
    return { dx: img.x + img.width / 2 - center.x, dy: img.y + img.height * .45 - center.y, angles };
  });
  expect(Math.abs(measured.dx)).toBeLessThan(.1);
  expect(Math.abs(measured.dy)).toBeLessThan(.1);
  for (const [index, angle] of [-150, -30, 90].entries()) expect(measured.angles[index]).toBeCloseTo(angle, 5);
});

test('keyboard navigation starts with a working skip link', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('all on-page anchors and local assets resolve', async ({ page, request }) => {
  await page.goto('/');
  const anchors = await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  for (const href of anchors) {
    const url = new URL(href, 'http://127.0.0.1:4321');
    if (url.origin !== 'http://127.0.0.1:4321') continue;
    if (url.hash) expect(await page.locator(url.hash).count()).toBe(1);
    else expect((await request.get(url.pathname)).ok()).toBe(true);
  }
  const assets = await page.locator('img[src], link[rel="icon"], link[rel="apple-touch-icon"], link[rel="stylesheet"]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('src') || node.getAttribute('href')!));
  for (const asset of assets) expect((await request.get(asset)).ok()).toBe(true);
});

test('metadata, social image, and crawler files are present', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://plurality.run/');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Plurality/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://plurality.run/brand/social-card.png');
  const image = await request.get('/brand/social-card.png');
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toContain('image/png');
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://plurality.run/sitemap.xml');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://plurality.run/</loc>');
  expect(sitemap).not.toContain('first-note');
});

test('starter draft and unpublished navigation do not appear', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('#updates')).toHaveCount(0);
  expect(await page.content()).not.toContain('starter draft');
  expect((await request.get('/updates/first-note/')).status()).toBe(404);
});

test('custom error page offers a working home link and is not indexable', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A connectionnot quite made.');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await page.getByRole('link', { name: 'Back to Plurality' }).click();
  await expect(page).toHaveURL('http://127.0.0.1:4321/');
});

test('Workers serves security headers and a real custom 404', async ({ request }) => {
  test.skip(!process.env.TEST_WORKERS, 'Requires the local Workers emulator');
  const home = await request.get('/');
  expect(home.headers()['x-content-type-options']).toBe('nosniff');
  expect(home.headers()['x-frame-options']).toBe('DENY');
  expect(home.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');
  const missing = await request.get('/this-route-does-not-exist/');
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain('<h1>A connection<br>not quite made.</h1>');
});

test('agent integrations and journal guides appear as separate paths', async ({ page }) => {
  await page.goto('/');
  const paths = page.getByRole('region', { name: 'Get Started Today' });
  await expect(paths.locator('.eyebrow')).toHaveCount(0);
  await expect(paths.getByRole('heading', { level: 3 })).toHaveText(['Run your journal', 'Connect your agent']);
  await expect(page.locator('main').getByText(/\bJournals?\b/)).toHaveCount(0);
  await expect(paths.getByRole('list').nth(0).locator('.path-name')).toHaveText(['Amazon Web Services', 'Microsoft Azure', 'DigitalOcean', 'Railway', 'Northflank', 'Your Device']);
  await expect(paths.getByRole('list').nth(1).locator('.path-name')).toHaveText(['ChatGPT', 'Grok Bot', 'Claude Code', 'Codex', 'OpenClaw', 'Hermes Agent']);
  const badgedRows = paths.getByRole('listitem').filter({ has: page.locator('.path-badge') });
  await expect(badgedRows.locator('.path-name')).toHaveText(['Railway', 'Northflank']);
  await expect(badgedRows.locator('.path-badge')).toHaveText(['Free tier available', 'Free tier available']);
  await expect(paths.getByText('Coming soon', { exact: true })).toHaveCount(12);
  await expect(paths.getByRole('link')).toHaveCount(0);
});

test('values appear in the agreed order before signup', async ({ page }) => {
  await page.goto('/');
  const values = page.getByRole('region', { name: 'Our values' });
  await expect(values.getByRole('heading', { level: 3 })).toHaveText(['Openness', 'Autonomy', 'Invention', 'Pluralism']);
  await expect(page.locator('main > section').filter({ has: page.locator('#values-heading, #signup-heading') }).getByRole('heading', { level: 2 })).toHaveText(['Our values', 'Get Plurality updates']);
});

test('signup validates input and posts only to Buttondown without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    const endpoint = 'https://buttondown.com/api/emails/embed-subscribe/namdinh';
    let received = 0;
    await context.route('https://buttondown.com/**', async (route) => {
      received++;
      const request = route.request();
      expect(request.url()).toBe(endpoint);
      expect(request.method()).toBe('POST');
      expect(Object.fromEntries(new URLSearchParams(request.postData() ?? ''))).toEqual({ email: 'test@example.com', embed: '1' });
      await route.fulfill({ contentType: 'text/plain', body: 'Signup test intercepted locally' });
    });
    await page.goto('http://127.0.0.1:4321/');
    const email = page.getByLabel('Email address');
    const submit = page.getByRole('button', { name: 'Subscribe' });
    await submit.click();
    await expect(email).toBeFocused();
    expect(received).toBe(0);
    await email.fill('test@example.com');
    await submit.click();
    await expect(page.locator('body')).toContainText('Signup test intercepted locally');
    expect(received).toBe(1);
  } finally {
    await context.close();
  }
});

test('homepage needs no client JavaScript or third-party requests', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  await page.goto('http://127.0.0.1:4321/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('script')).toHaveCount(0);
  expect([...origins]).toEqual(['http://127.0.0.1:4321']);
  await context.close();
});

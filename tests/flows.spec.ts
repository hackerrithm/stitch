import { expect, test, type Page } from '@playwright/test';

// Builds real PNG files in the browser so tests need no fixture files.
async function png(page: Page, name: string, w: number, h: number, color: string) {
  const bytes = await page.evaluate(async ([w, h, color]) => {
    const c = document.createElement('canvas'); c.width = w as number; c.height = h as number;
    const x = c.getContext('2d')!; x.fillStyle = color as string; x.fillRect(0, 0, c.width, c.height);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, [w, h, color]);
  return { name, mimeType: 'image/png', buffer: Buffer.from(bytes) };
}

async function load(page: Page) {
  await page.goto('/');
  const files = [await png(page, 'a.png', 600, 300, '#2b6cb0'), await png(page, 'b.png', 800, 500, '#2f855a')];
  await page.setInputFiles('input[type=file]', files);
  await expect(page.getByRole('img', { name: /Preview of 2 stitched images/ })).toBeVisible();
}

test('empty state explains how to start', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Stitch screenshots into one image.' })).toBeVisible();
});

test('stitches two images and reports natural size', async ({ page }) => {
  await load(page);
  // match width to smallest (600) + padding 64*2, gap 24: height = 300 + 24 + 375 + 128
  await expect(page.getByText('728 × 827').first()).toBeVisible();
});

test('seam slider changes the gap by keyboard', async ({ page }) => {
  await load(page);
  const seam = page.getByRole('slider', { name: 'Gap between image 1 and 2' });
  await seam.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(seam).toHaveAttribute('aria-valuenow', '35');
});

test('unreadable files show a message instead of breaking', async ({ page }) => {
  await page.goto('/');
  await page.setInputFiles('input[type=file]', { name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('nope') });
  await expect(page.getByRole('status')).toContainText('could not be read');
  await expect(page.getByRole('heading', { name: 'Stitch screenshots into one image.' })).toBeVisible();
});

test('pasting an image adds it', async ({ page }) => {
  await page.goto('/');
  const f = await png(page, 'p.png', 400, 400, '#c05621');
  await page.evaluate(async (bytes) => {
    const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(bytes)], 'p.png', { type: 'image/png' }));
    window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt }));
  }, Array.from(f.buffer));
  await expect(page.getByRole('img', { name: /Preview of 1 stitched/ })).toBeVisible();
});

test('Ctrl+S downloads a PNG', async ({ page }) => {
  await load(page);
  const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Control+s')]);
  expect(download.suggestedFilename()).toBe('stitched.png');
});

test('theme and settings persist across reload', async ({ page }) => {
  await load(page);
  await page.getByLabel('Theme').selectOption('darkroom');
  await page.getByRole('button', { name: 'Solid' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'darkroom');
  await expect(page.getByRole('button', { name: 'Solid' })).toHaveAttribute('aria-pressed', 'true');
});

test('security headers are present and nothing leaks the framework', async ({ request }) => {
  const res = await request.get('/');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('no-referrer');
  expect(h['x-powered-by']).toBeUndefined();
});

test('unknown routes show the custom 404', async ({ page }) => {
  const res = await page.goto('/nope');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('every backdrop renders without changing the layout size', async ({ page }) => {
  await load(page);
  const size = () => page.locator('canvas').evaluate((c: HTMLCanvasElement) => [c.width, c.height]);
  const before = await size();
  for (const name of ['Octagons', 'Squares', 'Snow', 'Sparkles', 'Gradient', 'Solid', 'Transparent']) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(await size()).toEqual(before);
  }
});

test('a custom background image fills the backdrop', async ({ page }) => {
  await load(page);
  await page.getByRole('button', { name: 'Your image', exact: true }).click();
  await page.getByLabel('Upload background').setInputFiles(await png(page, 'bg.png', 300, 200, '#c05621'));
  await expect(page.getByLabel('Change background')).toBeAttached();
  await page.waitForTimeout(200);
  const [r, g, b] = await page.locator('canvas').evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(4, 4, 1, 1).data]);
  expect(Math.abs(r - 0xc0) + Math.abs(g - 0x56) + Math.abs(b - 0x21)).toBeLessThan(12);
});

test('Share uses the native share sheet when the browser supports files', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(navigator, {
      canShare: () => true,
      share: async (d: ShareData) => { (window as unknown as { shared: string[] }).shared = (d.files ?? []).map((f) => `${f.name}:${f.type}`); },
    });
  });
  await load(page);
  await page.getByRole('button', { name: 'Share' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { shared?: string[] }).shared)).toEqual(['stitched.png:image/png']);
});

test('Share is hidden where the browser cannot share files', async ({ page }) => {
  await page.addInitScript(() => Object.assign(navigator, { canShare: undefined }));
  await load(page);
  await expect(page.getByRole('button', { name: 'Share' })).toHaveCount(0);
});

test('controls panel collapses and expands', async ({ page }) => {
  await load(page);
  const toggle = page.getByRole('button', { name: 'Hide controls' });
  await toggle.click();
  await expect(page.locator('#controls')).toHaveAttribute('inert', '');
  await expect(page.getByRole('button', { name: 'Show controls' })).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Show controls' }).click();
  await expect(page.locator('#controls')).not.toHaveAttribute('inert', '');
  await page.keyboard.press('[');
  await expect(page.locator('#controls')).toHaveAttribute('inert', '');
});

test('switching layout animates and settles at the side-by-side size', async ({ page }) => {
  await load(page);
  const size = () => page.locator('canvas').evaluate((c: HTMLCanvasElement) => [c.width, c.height]);
  const [w0, h0] = await size();
  await page.getByRole('button', { name: 'Side by side' }).click();
  await page.waitForTimeout(120);
  const [wm] = await size();
  expect(wm).toBeGreaterThan(w0); // mid-flight: already moving, not yet finished
  await expect.poll(async () => (await size())[0]).toBeGreaterThan(h0);
  await expect(page.getByRole('slider', { name: 'Gap between image 1 and 2' })).toBeVisible(); // handles return when settled
});

test('reduced motion switches layout instantly', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await load(page);
  await page.getByRole('button', { name: 'Side by side' }).click();
  await expect.poll(async () => page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width > c.height), { timeout: 1000 }).toBe(true);
});

test('hero offers sample images that load into the app', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas.hero-art')).toBeVisible();
  await page.getByRole('button', { name: 'Try sample images' }).click();
  await expect(page.getByRole('img', { name: /Preview of 3 stitched images/ })).toBeVisible();
});

test('notification pills pop up and can be dismissed', async ({ page }) => {
  await page.goto('/');
  await page.setInputFiles('input[type=file]', { name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('nope') });
  const pill = page.locator('.toast', { hasText: 'could not be read' });
  await expect(pill).toBeVisible();
  await pill.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(pill).toHaveCount(0);
});

test('social preview: Open Graph and Twitter metadata with an image that renders', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('property="og:image"');
  expect(html).toContain('name="twitter:card" content="summary_large_image"');
  const img = await request.get('/opengraph-image');
  expect(img.status()).toBe(200);
  expect(img.headers()['content-type']).toContain('image/png');
});

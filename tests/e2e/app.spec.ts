import { expect, test, type Page } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(dims.scrollWidth).toBeLessThanOrEqual(dims.innerWidth);
}

async function navigateToAppRoute(page: Page, href: string, isMobile: boolean): Promise<void> {
  if (isMobile) {
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const drawerLink = page.locator(`aside a[href="${href}"]`).last();
    await expect(drawerLink).toBeVisible();
    await drawerLink.click();
  } else {
    const railLink = page.locator(
      `aside[aria-label="Primary navigation"] nav a[href="${href}"]`,
    );
    await expect(railLink).toBeVisible();
    await railLink.click();
  }
  const urlPattern = href === '/' ? /\/$/ : new RegExp(`${href.replace('/', '\\/')}(?:\\?|$)`);
  await page.waitForURL(urlPattern, { timeout: 30_000 });
}

test.describe('Bitly-inspired URL Shortener E2E', () => {
  test('complete user journey: workspace gate, links, QR, campaigns, bio, unlock, analytics, and responsive layout', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile';
    const uid = `${testInfo.project.name}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const workspaceName = `Studio ${uid}`;
    const customAlias = `promo-${uid}`;
    const protectedAlias = `vault-${uid}`;
    const bioSlug = `bio-${uid}`;

    // 1. Workspace Gate & Lost-Name Warning (R2)
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Bitly-Style Link/i })).toBeVisible();
    await expect(page.getByTestId('workspace-warning-banner')).toContainText(
      /unique name.*permanently lose access/i,
    );
    await assertNoHorizontalOverflow(page);

    // Create unique workspace
    await page.locator('#workspace-name-input').fill(workspaceName);
    await page.getByRole('button', { name: /Create & Open Workspace/i }).click();

    // Active workspace dashboard renders with persistent reminder
    await expect(page.getByText(/Quick create: Short link/i)).toBeVisible();
    await expect(
      page.getByText(/losing it means permanently losing access to all data/i),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Leave workspace via Settings, test 409 duplicate rejection, then re-enter by name alone
    await navigateToAppRoute(page, '/settings', isMobile);
    await expect(page.getByRole('heading', { name: 'Workspace Settings' })).toBeVisible();
    await expect(page.getByTestId('workspace-warning-banner')).toContainText(workspaceName);
    await assertNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Leave \/ Switch Workspace/i }).click();
    await expect(page.locator('#workspace-name-input')).toBeVisible();

    // Duplicate workspace creation -> 409 error shown cleanly
    await page.locator('#workspace-name-input').fill(workspaceName);
    await page.getByRole('button', { name: /Create & Open Workspace/i }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)'),
    ).toContainText(/already taken/i);

    // Switch to Enter Workspace tab and enter by name alone
    await page.getByRole('tab', { name: 'Enter Workspace' }).click();
    await page.locator('#workspace-name-input').fill(workspaceName);
    await page.getByRole('button', { name: 'Enter Workspace' }).click();
    await expect(page.getByRole('heading', { name: 'Workspace Settings' })).toBeVisible();

    // 2. Campaign Creation with UTM Parameters (R3)
    await navigateToAppRoute(page, '/campaigns', isMobile);
    await expect(
      page.getByRole('heading', { name: /Campaigns & UTM Tracking/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /New Campaign/i }).click();
    await page.getByPlaceholder('Spring Product Launch').fill(`Launch ${uid}`);
    await page.getByPlaceholder('newsletter').fill('newsletter');
    await page.getByPlaceholder('email').fill('email');
    await page.getByPlaceholder('spring-launch').fill('spring26');
    await page.locator('button[type="submit"]', { hasText: 'Create Campaign' }).click();
    await expect(page.getByText(`Launch ${uid}`)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 3. Home Dashboard: Short link & QR Code switcher + Custom Alias + Password Link + Bulk Create
    await navigateToAppRoute(page, '/', isMobile);
    await expect(page.getByText(/Quick create: Short link/i)).toBeVisible();

    // Test Short link / QR Code pill switcher
    await page.getByRole('tab', { name: 'QR Code' }).click();
    await expect(page.getByText(/Quick create: QR Code/i)).toBeVisible();
    await page.locator('#quick-qr-target').fill('https://example.com/qr-preview');
    await page.getByRole('button', { name: 'Generate QR Code' }).click();
    await expect(page.locator('img[alt="Generated QR code"]')).toBeVisible();

    // Switch back to Short link tab and create a custom-alias link attached to the campaign
    await page.getByRole('tab', { name: 'Short link' }).click();
    await page
      .locator('#quick-destination-url')
      .fill('http://127.0.0.1:3000/link-unavailable?dest=offer');
    await page.getByRole('button', { name: /Custom alias, password & UTM/i }).click();
    await page.locator('#quick-custom-alias').fill(customAlias);
    await page.locator('#quick-campaign-select').selectOption({ label: `Launch ${uid}` });
    await page.getByLabel('Also create a QR Code for this link').check();
    await page.getByRole('button', { name: 'Create your short link' }).click();

    await expect(page.getByTestId('quick-created-result')).toContainText(`/r/${customAlias}`);
    await expect(page.locator(`img[alt="QR code for ${customAlias}"]`)).toBeVisible();

    // Create a password-protected + future-expiring link
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const localDatetime = new Date(
      futureDate.getTime() - futureDate.getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);

    await page
      .locator('#quick-destination-url')
      .fill('http://127.0.0.1:3000/link-unavailable?dest=vip-vault');
    await page.locator('#quick-custom-alias').fill(protectedAlias);
    await page.locator('#quick-expires-at').fill(localDatetime);
    await page.locator('#quick-password').fill('vip-pass-123');
    await page.getByRole('button', { name: 'Create your short link' }).click();
    await expect(page.getByTestId('quick-created-result')).toContainText(`/r/${protectedAlias}`);

    // Test Bulk Create modal
    await page.getByRole('button', { name: 'Bulk create links' }).click();
    await expect(page.getByRole('heading', { name: 'Bulk Create Short Links' })).toBeVisible();
    await page
      .locator('#bulk-urls-input')
      .fill(
        `https://example.com/bulk-1,bulk1-${uid},Bulk One\nhttps://example.com/bulk-2,bulk2-${uid},Bulk Two`,
      );
    await page.getByRole('button', { name: 'Create Bulk Links' }).click();
    await expect(page.getByText('Created: 2')).toBeVisible();
    await expect(page.getByText('Failed: 0')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();

    // 4. Verify Links Manager & QR Studio
    await navigateToAppRoute(page, '/links', isMobile);
    await expect(page.getByTestId(`link-card-${customAlias}`)).toBeVisible();
    await expect(page.getByTestId(`link-card-${protectedAlias}`)).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await navigateToAppRoute(page, '/qr', isMobile);
    await expect(page.getByRole('heading', { name: 'QR Code Studio' })).toBeVisible();
    await expect(page.locator('img[alt="QR code preview"]')).toBeVisible();
    const svgRes = await page.request.get(
      `/api/qr?target=${encodeURIComponent(customAlias)}&format=svg&download=1`,
    );
    expect(svgRes.status()).toBe(200);
    expect(svgRes.headers()['content-type']).toContain('image/svg+xml');
    const pngRes = await page.request.get(
      `/api/qr?target=${encodeURIComponent(customAlias)}&format=png&download=1`,
    );
    expect(pngRes.status()).toBe(200);
    expect(pngRes.headers()['content-type']).toContain('image/png');
    await assertNoHorizontalOverflow(page);

    // 5. Link-in-Bio Builder & Public Bio Page (R3)
    await navigateToAppRoute(page, '/bio', isMobile);
    await expect(page.getByRole('heading', { name: 'Link-in-Bio Builder' })).toBeVisible();
    await page.locator('#bio-slug').fill(bioSlug);
    await page.locator('#bio-title').fill(`Creator ${uid}`);
    await page.locator('#bio-description').fill('Official creator links');
    await page
      .locator('form input[type="url"]')
      .first()
      .fill('http://127.0.0.1:3000/link-unavailable?dest=bio');
    await page.getByRole('button', { name: 'Save Bio Page' }).click();
    await expect(page.getByText('Link-in-Bio page saved!')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Visit public /bio/[slug] and click item
    await page.goto(`/bio/${bioSlug}`);
    await expect(page.getByRole('heading', { name: `Creator ${uid}` })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.locator('a[href*="/api/bio/"]').first().click();
    await expect(page).toHaveURL(/\/link-unavailable\?dest=bio/);

    // 6. Short Link Redirect + Password Unlock Flow + Telemetry (R3 & R4)
    // Verify HTTP 302 + merged UTM parameters for active link
    const redirectRes = await page.request.get(`/r/${customAlias}`, {
      maxRedirects: 0,
    });
    expect(redirectRes.status()).toBe(302);
    const locationHeader = redirectRes.headers()['location'];
    expect(locationHeader).toContain('http://127.0.0.1:3000/link-unavailable');
    expect(locationHeader).toContain('dest=offer');
    expect(locationHeader).toContain('utm_source=newsletter');
    expect(locationHeader).toContain('utm_campaign=spring26');

    // Visit password-protected link -> redirected to /unlock/[alias]
    await page.goto(`/r/${protectedAlias}`);
    await expect(page).toHaveURL(new RegExp(`/unlock/${protectedAlias}`));
    await expect(page.getByRole('heading', { name: 'Protected Short Link' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Wrong password -> 401 message shown
    await page.locator('#unlock-password-input').fill('wrong-pass');
    await page.getByRole('button', { name: /Unlock & Continue/i }).click();
    await expect(
      page.locator('[role="alert"]:not(#__next-route-announcer__)'),
    ).toContainText(/Incorrect password/i);

    // Correct password -> 200 and navigates to destination
    await page.locator('#unlock-password-input').fill('vip-pass-123');
    await page.getByRole('button', { name: /Unlock & Continue/i }).click();
    await expect(page).toHaveURL(/\/link-unavailable\?dest=vip-vault/);

    // 7. Analytics Dashboard & 1d / 7d / 30d Switcher
    await page.goto('/analytics');
    await expect(
      page.getByRole('heading', { name: /Click & Visitor Analytics/i }),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const windowGroup = page.getByRole('group', { name: 'Analytics window selector' });
    await windowGroup.getByRole('button', { name: '1d', exact: true }).click();
    await expect(page.getByText('total engagements')).toBeVisible();
    await windowGroup.getByRole('button', { name: '30d', exact: true }).click();
    await windowGroup.getByRole('button', { name: '7d', exact: true }).click();

    // At least 3 engagements occurred (bio item visit + customAlias redirect + protectedAlias unlock)
    await expect(page.getByText(`/r/${customAlias}`, { exact: true })).toBeVisible();
    await expect(page.getByText(`/r/${protectedAlias}`, { exact: true })).toBeVisible();

    // Return to Home Dashboard and confirm overview counter is non-zero (>= 3)
    await navigateToAppRoute(page, '/', isMobile);
    await expect(page.getByTestId('overview-total-clicks')).toHaveText(/^[1-9]\d*$/);
    const totalText = await page.getByTestId('overview-total-clicks').innerText();
    expect(Number(totalText.replace(/[^0-9]/g, ''))).toBeGreaterThanOrEqual(3);
  });
});

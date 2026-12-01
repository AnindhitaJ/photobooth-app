import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

const hasUserCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

const PRODUCT_PAGES = [
  { path: '/ganci', title: /Ganci Photo Insert/i, label: 'Ganci' },
  { path: '/idcard', title: /ID Card Photobooth/i, label: 'ID Card' },
  { path: '/kalender', title: /Photobooth Kalender/i, label: 'Kalender' },
  { path: '/certificate', title: /Certificate Photobooth/i, label: 'Certificate' },
  { path: '/vintage', title: /Photobooth Vintage/i, label: 'Vintage' },
  { path: '/magazine', title: /Magazine Cover/i, label: 'Magazine' },
  { path: '/newspaper', title: /Newspaper Cover/i, label: 'Newspaper' },
];

if (hasUserCreds) {
  describe('Halaman produk photobooth', { session: 'user', tags: ['auth', 'products'] }, () => {
    for (const page of PRODUCT_PAGES) {
      test(`halaman ${page.label} (${page.path}) terbuka`, async ({ app, browser }) => {
        await app.open(page.path);

        await expect(browser).toHaveTitle(page.title);
        await expect(browser.locator('body')).toBeVisible();
      });
    }
  });
} else {
  describe('Halaman produk photobooth (butuh .env)', { tags: ['auth', 'products'] }, () => {
    test.skip('isi E2E_USER_EMAIL dan E2E_USER_PASSWORD di .env untuk menjalankan suite ini', async () => {});
  });
}

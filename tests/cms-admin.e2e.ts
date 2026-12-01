import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

const hasAdminCreds = Boolean(
  (process.env.E2E_ADMIN_EMAIL && process.env.E2E_ADMIN_PASSWORD) ||
  (process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD)
);

if (hasAdminCreds) {
  describe('CMS, Admin & Galeri', { session: 'admin', tags: ['auth', 'admin'] }, () => {
    test('halaman gallery terbuka setelah login', async ({ app, browser }) => {
      await app.open('/gallery');

      await expect(browser).toHaveTitle(/Galeri/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman admin template manager terbuka', async ({ app, browser }) => {
      await app.open('/admin');

      await expect(browser).toHaveTitle(/Admin - Template Manager/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman cms admin terbuka', async ({ app, browser }) => {
      await app.open('/cms');

      await expect(browser).toHaveTitle(/CMS - Photobooth Admin/i);
      await expect(browser.locator('body')).toBeVisible();
    });
  });
} else {
  describe('CMS, Admin & Galeri (butuh .env)', { tags: ['auth', 'admin'] }, () => {
    test.skip('isi E2E_USER_EMAIL/E2E_ADMIN_EMAIL dan password di .env untuk menjalankan suite ini', async () => { });
  });
}

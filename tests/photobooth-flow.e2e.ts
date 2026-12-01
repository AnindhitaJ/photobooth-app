import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

const hasUserCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);

if (hasUserCreds) {
  describe('Alur photobooth utama', { session: 'user', tags: ['auth', 'photobooth'] }, () => {
    test('dashboard app terbuka setelah login', async ({ app, browser }) => {
      await app.open('/app');

      await expect(browser).toHaveTitle(/Dashboard LUX Photobooth/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman pilih template terbuka', async ({ app, browser }) => {
      await app.open('/template');

      await expect(browser).toHaveTitle(/Pilih Template/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman upload foto terbuka', async ({ app, browser }) => {
      await app.open('/upload-photo');

      await expect(browser).toHaveTitle(/Upload Foto/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman kamera terbuka', async ({ app, browser }) => {
      await app.open('/camera');

      await expect(browser).toHaveTitle(/Kamera/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman filter terbuka', async ({ app, browser }) => {
      await app.open('/filter');

      await expect(browser).toHaveTitle(/Beauty Filter/i);
      await expect(browser.locator('body')).toBeVisible();
    });

    test('halaman result terbuka', async ({ app, browser }) => {
      await app.open('/result');

      await expect(browser).toHaveTitle(/Hasil/i);
      await expect(browser.locator('body')).toBeVisible();
    });
  });
} else {
  describe('Alur photobooth utama (butuh .env)', { tags: ['auth', 'photobooth'] }, () => {
    test.skip('isi E2E_USER_EMAIL dan E2E_USER_PASSWORD di .env untuk menjalankan suite ini', async () => {});
  });
}

import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

describe('Halaman publik & auth guard', { tags: ['public'] }, () => {
  test('root "/" mengarah ke halaman login', async ({ app, browser }) => {
    await app.open('/');

    await expect(browser).toHaveURL(/\/login(\.html)?$/);
    await expect(browser.locator('#cardTitle')).toContainText('Selamat Datang');
  });

  test('halaman login menampilkan form email, password, dan tombol login', async ({ app, browser }) => {
    await app.open('/login');

    await expect(browser.locator('#loginEmail')).toBeVisible();
    await expect(browser.locator('#loginPassword')).toBeVisible();
    await expect(browser.locator('#btnLogin')).toBeVisible();
  });

  test('submit login kosong menampilkan pesan error', async ({ app, browser }) => {
    await app.open('/login');
    await browser.locator('#btnLogin').click();

    await expect(browser.locator('#errorMsg')).toBeVisible();
  });

  test('halaman about terbuka dengan baik', async ({ app, browser }) => {
    await app.open('/about');

    await expect(browser).toHaveTitle(/LUX Photobooth/i);
    await expect(browser.locator('body')).toBeVisible();
  });

  test('halaman reset-password terbuka dengan baik', async ({ app, browser }) => {
    await app.open('/reset-password');

    await expect(browser).toHaveTitle(/Reset Password/i);
    await expect(browser.locator('body')).toBeVisible();
  });

  test('halaman app mengarahkan user yang belum login ke login', async ({ app, browser }) => {
    await app.open('/app');

    await expect(browser).toHaveURL(/\/login(\.html)?(\?.*)?$/);
  });

  test('halaman cms mengarahkan user yang belum login ke login', async ({ app, browser }) => {
    await app.open('/cms');

    await expect(browser).toHaveURL(/\/login(\.html)?(\?.*)?$/);
  });

  test('halaman gallery mengarahkan user yang belum login ke login', async ({ app, browser }) => {
    await app.open('/gallery');

    await expect(browser).toHaveURL(/\/login(\.html)?(\?.*)?$/);
  });
});

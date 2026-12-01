import { test } from '@e2e-dev/web';
import { expect, credentials } from 'e2e';

const hasUserCreds = Boolean(process.env.E2E_USER_EMAIL && process.env.E2E_USER_PASSWORD);
const hasAdminCreds = Boolean(
  (process.env.E2E_ADMIN_EMAIL && process.env.E2E_ADMIN_PASSWORD) || hasUserCreds
);

if (hasUserCreds) {
  test.setup('login sebagai user', { sessions: ['user'] }, async ({ app, browser, session }) => {
    const user = credentials.user('user');
    await app.open('/login');
    await browser.locator('#loginEmail').fill(user.username);
    await browser.locator('#loginPassword').fill(user.password);
    await browser.locator('#btnLogin').click();

    await expect(browser).toHaveURL(/\/app(\.html)?(\?.*)?$/);
    await session.save('user');
  });
}

if (hasAdminCreds) {
  test.setup('login sebagai admin', { sessions: ['admin'] }, async ({ app, browser, session }) => {
    const admin = credentials.user('admin');
    await app.open('/login');
    await browser.locator('#loginEmail').fill(admin.username);
    await browser.locator('#loginPassword').fill(admin.password);
    await browser.locator('#btnLogin').click();

    await expect(browser).toHaveURL(/\/app(\.html)?(\?.*)?$/);
    await session.save('admin');
  });
}

import fs from 'node:fs';
import path from 'node:path';
import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';

// Muat .env lokal jika tersedia (Node >=20.12 punya process.loadEnvFile)
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Abaikan jika gagal memuat .env
  }
}

export default {
  workers: 1,
  targets: [{
    engine: web(),
    app: {
      url: process.env.APP_URL ?? 'http://localhost:4173',
      ...(process.env.APP_URL
        ? {}
        : { command: { executable: 'npm', args: ['run', 'serve'] } }),
    },
  }],
  credentials: {
    user: {
      username: process.env.E2E_USER_EMAIL || 'unconfigured@example.invalid',
      password: () => process.env.E2E_USER_PASSWORD ?? '',
    },
    admin: {
      username: process.env.E2E_ADMIN_EMAIL || process.env.E2E_USER_EMAIL || 'unconfigured@example.invalid',
      password: () => process.env.E2E_ADMIN_PASSWORD || process.env.E2E_USER_PASSWORD || '',
    },
  },
} satisfies E2EConfig;

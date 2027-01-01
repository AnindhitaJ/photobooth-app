/**
 * Consolidated Super-Admin API endpoint (/api/admin-actions).
 * Combines create-user, update-permissions, and send-pro-email into one
 * Vercel Serverless Function to stay well within Vercel Hobby plan limits.
 *
 * Routes:
 * - POST /api/admin-actions?action=create-user
 * - POST /api/admin-actions?action=update-permissions
 * - POST /api/admin-actions?action=send-pro-email
 */

import createUserHandler from './_admin/create-user.js';
import updatePermissionsHandler from './_admin/update-permissions.js';
import sendProEmailHandler from './_admin/send-pro-email.js';

const HANDLERS = {
  'create-user': createUserHandler,
  'update-permissions': updatePermissionsHandler,
  'send-pro-email': sendProEmailHandler
};

export default async function handler(req, res) {
  const action = String(req.query?.action || req.body?.action || '').trim().toLowerCase();
  const target = HANDLERS[action];
  if (!target) {
    return res.status(400).json({
      ok: false,
      error: `Action admin tidak dikenali: ${action || '(kosong)'}`
    });
  }
  return target(req, res);
}

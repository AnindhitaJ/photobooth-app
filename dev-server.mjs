import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY_BYTES = 12 * 1024 * 1024; // 12 MB (supports 4 MB base64 uploads)

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
  return true;
}

function loadEnvFiles() {
  const loaded = [];
  for (const name of ['.env.local', '.env']) {
    if (parseEnvFile(path.join(ROOT_DIR, name))) {
      loaded.push(name);
    }
  }
  return loaded;
}

function loadVercelConfig() {
  const vercelPath = path.join(ROOT_DIR, 'vercel.json');
  if (!fs.existsSync(vercelPath)) {
    return { headers: [], rewrites: [], redirects: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
    return {
      headers: Array.isArray(parsed.headers) ? parsed.headers : [],
      rewrites: Array.isArray(parsed.rewrites) ? parsed.rewrites : [],
      redirects: Array.isArray(parsed.redirects) ? parsed.redirects : []
    };
  } catch (err) {
    console.warn('[dev-server] Gagal membaca vercel.json:', err.message);
    return { headers: [], rewrites: [], redirects: [] };
  }
}

function matchVercelSource(source, pathname) {
  if (source === '/(.*)') return true;
  if (source === pathname) return true;
  if (source.includes('(') || source.includes('*')) {
    try {
      const regex = new RegExp(`^${source}$`);
      return regex.test(pathname);
    } catch (_) {
      return false;
    }
  }
  return false;
}

function applyVercelHeaders(res, config, paths) {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  for (const rule of config.headers) {
    if (!rule?.source || !Array.isArray(rule.headers)) continue;
    if (uniquePaths.some((p) => matchVercelSource(rule.source, p))) {
      for (const h of rule.headers) {
        if (h?.key && typeof h.value === 'string') {
          res.setHeader(h.key, h.value);
        }
      }
    }
  }
}

function isBlockedStaticPath(relPath) {
  const segments = relPath.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  const first = segments[0].toLowerCase();
  if (first === 'node_modules' || first === '.git' || first === '.vercel' || first === 'api') {
    return true;
  }
  if (first === 'dev-server.mjs') return true;
  if (segments.some((s) => s === '.env' || s.startsWith('.env.'))) {
    return true;
  }
  return false;
}

async function readRequestBody(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return undefined;

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      const err = new Error('Request body terlalu besar');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return undefined;

  const raw = Buffer.concat(chunks);
  const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (contentType === 'application/json') {
    const text = raw.toString('utf8').trim();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch (_) {
      const err = new Error('JSON body tidak valid');
      err.status = 400;
      throw err;
    }
  }
  if (contentType === 'application/x-www-form-urlencoded') {
    return Object.fromEntries(new URLSearchParams(raw.toString('utf8')).entries());
  }
  if (contentType.startsWith('text/')) {
    return raw.toString('utf8');
  }
  // Fallback: attempt JSON parse if it looks like JSON, else string
  const text = raw.toString('utf8');
  if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
    try {
      return JSON.parse(text);
    } catch (_) {
      return text;
    }
  }
  return raw;
}

function enhanceResponse(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    if (!res.headersSent && !res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(data));
    return res;
  };
  res.send = (body) => {
    if (body === undefined || body === null) {
      res.end();
      return res;
    }
    if (Buffer.isBuffer(body) || body instanceof Uint8Array) {
      if (!res.headersSent && !res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/octet-stream');
      }
      res.end(body);
      return res;
    }
    if (typeof body === 'object') {
      return res.json(body);
    }
    if (!res.headersSent && !res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    }
    res.end(String(body));
    return res;
  };
  res.redirect = (statusOrUrl, maybeUrl) => {
    const status = typeof statusOrUrl === 'number' ? statusOrUrl : 307;
    const location = typeof statusOrUrl === 'number' ? maybeUrl : statusOrUrl;
    res.statusCode = status;
    res.setHeader('Location', location);
    res.end();
    return res;
  };
  return res;
}

function buildQueryObject(searchParams) {
  const query = {};
  for (const [key, value] of searchParams.entries()) {
    if (key in query) {
      query[key] = Array.isArray(query[key]) ? [...query[key], value] : [query[key], value];
    } else {
      query[key] = value;
    }
  }
  return query;
}

async function handleApiRequest(req, res, urlObj) {
  const apiSlug = urlObj.pathname.replace(/^\/api\/+/, '').replace(/\.js$/, '');
  if (!apiSlug || apiSlug.includes('..') || !/^[A-Za-z0-9/_-]+$/.test(apiSlug)) {
    enhanceResponse(res).status(404).json({ ok: false, error: 'API route tidak ditemukan' });
    return;
  }

  const apiFile = path.resolve(ROOT_DIR, 'api', `${apiSlug}.js`);
  const apiRoot = path.resolve(ROOT_DIR, 'api');
  if (!apiFile.startsWith(apiRoot + path.sep) || !fs.existsSync(apiFile)) {
    enhanceResponse(res).status(404).json({ ok: false, error: `Endpoint /api/${apiSlug} tidak ditemukan` });
    return;
  }

  enhanceResponse(res);
  req.query = buildQueryObject(urlObj.searchParams);

  try {
    req.body = await readRequestBody(req);
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message });
    return;
  }

  try {
    const stat = fs.statSync(apiFile);
    const modUrl = `${pathToFileURL(apiFile).href}?v=${stat.mtimeMs}`;
    const mod = await import(modUrl);
    if (typeof mod.default !== 'function') {
      res.status(500).json({ ok: false, error: `Handler default tidak ditemukan di api/${apiSlug}.js` });
      return;
    }
    await mod.default(req, res);
    if (!res.writableEnded) {
      res.end();
    }
  } catch (err) {
    console.error(`[dev-server] Error di /api/${apiSlug}:`, err);
    if (!res.headersSent) {
      res.status(500).json({ ok: false, error: err?.message || 'Internal server error' });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}

function serveStaticFile(req, res, filePath, vercelConfig, matchedPaths) {
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';

  applyVercelHeaders(res, vercelConfig, matchedPaths);
  if (!res.getHeader('Content-Type')) {
    res.setHeader('Content-Type', mime);
  }
  res.setHeader('Content-Length', String(stat.size));

  if (req.method === 'HEAD') {
    res.statusCode = 200;
    res.end();
    return;
  }

  res.statusCode = 200;
  const stream = fs.createReadStream(filePath);
  stream.on('error', (err) => {
    console.error('[dev-server] Gagal baca file:', filePath, err.message);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end('Internal server error');
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
}

// 1. Load .env.local / .env before any API handler is imported
const loadedEnvFiles = loadEnvFiles();
const vercelConfig = loadVercelConfig();

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  // Handle /api/*
  if (pathname === '/api' || pathname.startsWith('/api/')) {
    await handleApiRequest(req, res, urlObj);
    return;
  }

  // Handle Vercel redirects
  for (const redir of vercelConfig.redirects) {
    if (redir?.source === pathname && redir?.destination) {
      const target = redir.destination + (urlObj.search || '');
      res.statusCode = redir.permanent ? 308 : 307;
      res.setHeader('Location', target);
      res.end();
      return;
    }
  }

  // Handle Vercel rewrites
  let resolvedPathname = pathname;
  for (const rw of vercelConfig.rewrites) {
    if (rw?.source === pathname && rw?.destination) {
      resolvedPathname = rw.destination;
      break;
    }
  }

  if (resolvedPathname === '/') {
    resolvedPathname = '/index.html';
  }

  const relPath = resolvedPathname.replace(/^\/+/, '');
  if (isBlockedStaticPath(relPath)) {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Forbidden');
    return;
  }

  let candidate = path.resolve(ROOT_DIR, relPath);
  if (!candidate.startsWith(ROOT_DIR + path.sep) && candidate !== ROOT_DIR) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  } else if (!fs.existsSync(candidate) && !path.extname(candidate) && fs.existsSync(`${candidate}.html`)) {
    candidate = `${candidate}.html`;
  }

  if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(`404 Not Found: ${pathname}`);
    return;
  }

  serveStaticFile(req, res, candidate, vercelConfig, [pathname, resolvedPathname]);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log(`  LUX Photobooth Local Dev Server`);
  console.log(`  ➜  Local:   http://localhost:${PORT}`);
  console.log(`  ➜  Env:     ${loadedEnvFiles.length ? loadedEnvFiles.join(', ') : '(belum ada .env.local / .env)'}`);

  const requiredForApi = [
    'SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'R2_ENDPOINT',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_BUCKET',
    'R2_PUBLIC_URL'
  ];
  const missing = requiredForApi.filter((k) => !process.env[k]);
  if (missing.length > 0) {
    console.log(`  ⚠  API env belum lengkap di .env.local: ${missing.join(', ')}`);
    console.log(`     (Frontend & login Supabase tetap jalan, tapi endpoint /api/* butuh variabel di atas)`);
  } else {
    console.log(`  ✓  Semua env Supabase & R2 siap untuk /api/*`);
  }
  console.log('');
});

const fs = require('fs');
const path = require('path');

// DATABASE_URL is set by Prisma Compute environment or .env file
if (!process.env.PORT) {
  process.env.PORT = '3000';
}

// Minimal .env loader (no external dependency)
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (key && process.env[key] === undefined) process.env[key] = val;
    }
  }
} catch (e) { /* ignore */ }

const express = require('express');
const { prisma, init, disconnect } = require('./db.cjs');
const EMBEDDED_HTML = require('./embedded-html.cjs');
const { seed } = require('./seed.cjs');
const { cookieParser } = require('./auth.cjs');

const authRoutes = require('./routes/auth.cjs');
const toolsRoutes = require('./routes/tools.cjs');
const categoriesRoutes = require('./routes/categories.cjs');
const borrowingsRoutes = require('./routes/borrowings.cjs');
const dashboardRoutes = require('./routes/dashboard.cjs');
const settingsRoutes = require('./routes/settings.cjs');
const ownershipRoutes = require('./routes/ownership.cjs');
const returnsRoutes = require('./routes/returns.cjs');

async function start() {
  if (!process.env.DATABASE_URL) {
    console.error('FATAL: DATABASE_URL is not set. Cannot start without a database connection.');
    process.exit(1);
  }
  await init();
  await seed();

  const app = express();
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // Security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
  });

  // Rate limiter for login
  const loginAttempts = new Map();
  function rateLimitLogin(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = 15 * 60 * 1000;
    const max = 5;
    let entry = loginAttempts.get(ip);
    if (!entry || now - entry.start > windowMs) {
      entry = { start: now, count: 0 };
      loginAttempts.set(ip, entry);
    }
    if (entry.count >= max) {
      const retryAfter = Math.ceil((windowMs - (now - entry.start)) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Too many login attempts. Try again later.' });
    }
    entry.count += 1;
    next();
  }
  app.use('/api/auth/login', rateLimitLogin);

  app.use('/api/auth', authRoutes);
  app.use('/api/tools', toolsRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/borrowings', borrowingsRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/ownership', ownershipRoutes);
  app.use('/api/returns', returnsRoutes);

  // Resolve public directory from multiple possible locations
  let publicDir = null;
  const candidates = [
    path.join(__dirname, 'public'),
    path.join(process.cwd(), 'public'),
    path.join(process.cwd(), 'dist', 'public'),
    path.join('/mnt/app/code', 'public'),
    path.join('/mnt/app/code', 'dist', 'public'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'index.html'))) { publicDir = c; break; }
  }
  if (publicDir) app.use(express.static(publicDir));
  // Cache index.html content
  let indexHtml = null;
  if (publicDir) {
    try { indexHtml = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8'); } catch (e) {}
  }
  if (!indexHtml) {
    indexHtml = EMBEDDED_HTML;
  }

  // Inject client-side navigation fix so browser Back/Forward work within the SPA
  if (indexHtml) {
    const oldGoStart = indexHtml.indexOf('function go(id) {');
    if (oldGoStart !== -1) {
      const oldGoEndMarker = '}\n\nfunction adminTab';
      let oldGoEnd = indexHtml.indexOf(oldGoEndMarker, oldGoStart);
      if (oldGoEnd === -1) {
        const altMarker = '}\r\n\r\nfunction adminTab';
        oldGoEnd = indexHtml.indexOf(altMarker, oldGoStart);
      }
      if (oldGoEnd !== -1) {
        const oldGo = indexHtml.substring(oldGoStart, oldGoEnd + '}'.length);
        const newGo = `function go(id, replace = false) {
  if (id === 'admin') {
    api('/auth/me').then(() => {
      navigateToPage('admin', replace);
      adminTab(currentAdminTab || 'overview');
    }).catch(() => go('login'));
    return;
  }
  navigateToPage(id, replace);
  if (id === 'inventory') renderInventory();
  if (id === 'borrow') renderBorrow();
  if (id === 'contact') loadContactInfo();
}

function navigateToPage(id, replace = false) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(id);
  if (page) page.classList.add('active');
  const mp = document.getElementById('menuPanel');
  if (mp) mp.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Update browser history so Back/Forward work within the SPA
  const url = '#' + id;
  if (replace) {
    history.replaceState({ page: id }, '', url);
  } else {
    history.pushState({ page: id }, '', url);
  }
}

// Handle browser back/forward buttons
window.addEventListener('popstate', (event) => {
  if (event.state && event.state.page) {
    navigateToPage(event.state.page, true);
    if (event.state.page === 'admin') {
      adminTab(currentAdminTab || 'overview');
    }
  }
});

// Initialize history on page load
document.addEventListener('DOMContentLoaded', () => {
  const hash = window.location.hash.slice(1);
  if (hash && document.getElementById(hash)) {
    history.replaceState({ page: hash }, '', '#' + hash);
  } else {
    history.replaceState({ page: 'home' }, '', '#home');
  }
}`;
        indexHtml = indexHtml.replace(oldGo, newGo);
      }
    }
  }

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    if (req.method !== 'GET') return next();
    if (indexHtml) res.type('html').send(indexHtml);
    else if (publicDir) res.sendFile(path.join(publicDir, 'index.html'));
    else res.status(404).send('Not found');
  });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAE RIT Tool Management running at http://0.0.0.0:${PORT}`);
  });
}

start().catch(e => { console.error('Startup failed:', e); process.exit(1); });

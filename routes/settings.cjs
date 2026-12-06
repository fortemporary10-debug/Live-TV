const express = require('express');
const { prisma } = require('../db.cjs');
const { authMiddleware, adminOnly, ownerOnly } = require('../auth.cjs');

const router = express.Router();

router.get('/', async (req, res) => {
  const rows = await prisma.orm.public.Setting.all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  // Include username from users table if authenticated
  try {
    const cookieHeader = req.headers.cookie || '';
    const tokenMatch = cookieHeader.match(/sae_admin_token=([^;]+)/);
    if (tokenMatch) {
      const jwt = require('jsonwebtoken');
      const { JWT_SECRET } = require('../auth.cjs');
      const decoded = jwt.verify(tokenMatch[1], JWT_SECRET);
      if (decoded && decoded.id) {
        const user = await prisma.orm.public.User.first({ id: decoded.id });
        if (user) obj.username = user.username;
      }
    }
  } catch(e) { /* not authenticated, skip username */ }
  res.json(obj);
});

router.put('/', authMiddleware, ownerOnly, async (req, res) => {
  const body = req.body || {};
  for (const [k, v] of Object.entries(body)) {
    // Handle username update (updates users table, not settings)
    if (k === 'username') {
      await prisma.orm.public.User.where({ id: req.user.id }).update({ username: String(v).trim() });
      continue;
    }
    const existing = await prisma.orm.public.Setting.first({ key: String(k) });
    if (existing) {
      await prisma.orm.public.Setting.where({ key: String(k) }).update({ value: v == null ? null : String(v) });
    } else {
      await prisma.orm.public.Setting.create({ key: String(k), value: v == null ? null : String(v) });
    }
  }
  const { logActivity } = require('./categories.cjs');
  logActivity(req.user.id, 'update', 'settings', 'Updated admin settings');
  const rows = await prisma.orm.public.Setting.all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  // Include username in response
  const user = await prisma.orm.public.User.first({ id: req.user.id });
  if (user) obj.username = user.username;
  res.json(obj);
});

router.post('/reset', authMiddleware, ownerOnly, async (req, res) => {
  await prisma.transaction(async (tx) => {
    // Delete ALL borrowing records (no history kept)
    await tx.orm.public.Borrowing.where((m) => m.id.isNotNull()).deleteAll();
    // Delete ALL borrowing items
    await tx.orm.public.BorrowingItem.where((m) => m.id.isNotNull()).deleteAll();
    // Reset all tools to full available stock
    await tx.execute(tx.raw.sql`UPDATE "tools" SET "available" = "total"`.affectedCount().build());
    // Clear return events
    await tx.orm.public.ReturnEvent.where((m) => m.id.isNotNull()).deleteAll();
    // Clear activity log
    await tx.orm.public.ActivityLog.where((m) => m.id.isNotNull()).deleteAll();
  });

  const { logActivity } = require('./categories.cjs');
  logActivity(req.user.id, 'reset', 'system', 'Reset all borrowing records and inventory to full stock');

  res.json({ ok: true, message: 'All borrowing records and history have been cleared. All tools restored to full stock.' });
});

module.exports = router;

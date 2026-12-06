const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, adminOnly, ownerOnly } = require('../auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const rows = await prisma.setting.findMany();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  // Include username from users table if authenticated
  try {
    const cookieHeader = req.headers.cookie || '';
    const tokenMatch = cookieHeader.match(/sae_admin_token=([^;]+)/);
    if (tokenMatch) {
      const jwt = require('jsonwebtoken');
      const { JWT_SECRET } = require('../auth');
      const decoded = jwt.verify(tokenMatch[1], JWT_SECRET);
      if (decoded && decoded.id) {
        const user = await prisma.user.findUnique({ where: { id: decoded.id } });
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
      await prisma.user.update({
        where: { id: req.user.id },
        data: { username: String(v).trim() }
      });
      continue;
    }
    await prisma.setting.upsert({
      where: { key: String(k) },
      update: { value: v == null ? null : String(v) },
      create: { key: String(k), value: v == null ? null : String(v) }
    });
  }
  const { logActivity } = require('./categories');
  logActivity(req.user.id, 'update', 'settings', 'Updated admin settings');
  const rows = await prisma.setting.findMany();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  // Include username in response
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (user) obj.username = user.username;
  res.json(obj);
});

router.post('/reset', authMiddleware, ownerOnly, async (req, res) => {
  await prisma.$transaction([
    // Delete ALL borrowing records (no history kept)
    prisma.borrowing.deleteMany({}),
    // Delete ALL borrowing items
    prisma.borrowingItem.deleteMany({}),
    // Reset all tools to full available stock
    prisma.$executeRawUnsafe(`UPDATE "tools" SET "available" = "total"`),
    // Clear return events
    prisma.returnEvent.deleteMany({}),
    // Clear activity log
    prisma.activityLog.deleteMany({})
  ], { timeout: 60000 });

  const { logActivity } = require('./categories');
  logActivity(req.user.id, 'reset', 'system', 'Reset all borrowing records and inventory to full stock');

  res.json({ ok: true, message: 'All borrowing records and history have been cleared. All tools restored to full stock.' });
});

module.exports = router;

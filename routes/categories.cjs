const express = require('express');
const { prisma } = require('../db.cjs');
const { authMiddleware, adminOnly } = require('../auth.cjs');

const router = express.Router();

router.get('/', async (req, res) => {
  const rows = await prisma.orm.public.Category
    .include('tools', (t) => t.count())
    .orderBy((c) => c.name.asc())
    .all();
  res.json(rows.map(c => ({
    id: c.id, name: c.name, icon: c.icon, created_at: c.createdAt, updated_at: c.updatedAt,
    tool_count: c.tools
  })));
});

router.post('/', authMiddleware, adminOnly, async (req, res) => {
  const { name, icon } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Category name is required.' });
  try {
    const row = await prisma.orm.public.Category.create({ name: String(name).trim(), icon: String(icon || '📦').trim() || '📦' });
    const { audit } = require('./ownership.cjs');
    audit(req.user.id, 'create', 'category', row.id, `Created category ${row.name}`, req.ip);
    res.status(201).json({ id: row.id, name: row.name, icon: row.icon, created_at: row.createdAt, updated_at: row.updatedAt });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.orm.public.Category.first({ id });
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
  const icon = req.body?.icon !== undefined ? String(req.body.icon).trim() : existing.icon;
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  try {
    const row = await prisma.orm.public.Category.where({ id }).update({ name, icon: icon || existing.icon });
    const { audit } = require('./ownership.cjs');
    audit(req.user.id, 'update', 'category', id, `Updated category ${name}`, req.ip);
    res.json({ id: row.id, name: row.name, icon: row.icon, created_at: row.createdAt, updated_at: row.updatedAt });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.orm.public.Category.first({ id });
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const toolCount = (await prisma.orm.public.Tool
    .where({ categoryId: id })
    .aggregate((a) => ({ n: a.count() }))).n;
  const reassign = req.body?.reassign_category_id ? Number(req.body.reassign_category_id) : null;
  if (toolCount > 0) {
    if (!reassign) return res.status(400).json({ error: 'Category still has tools. Reassign them first.' });
    const target = await prisma.orm.public.Category.first({ id: reassign });
    if (!target) return res.status(400).json({ error: 'Reassign target category not found.' });
    await prisma.transaction(async (tx) => {
      await tx.orm.public.Tool.where({ categoryId: id }).updateAll({ categoryId: reassign });
      await tx.orm.public.Category.where({ id }).delete();
    });
  } else {
    await prisma.orm.public.Category.where({ id }).delete();
  }
  const { audit } = require('./ownership.cjs');
  audit(req.user.id, 'delete', 'category', id, `Deleted category ${existing.name}`, req.ip);
  res.json({ ok: true });
});

module.exports = router;
module.exports.audit = async (userId, action, entity, details) => {
  try { await prisma.orm.public.AuditLog.create({ userId, action, entity, details }); } catch (e) {}
};
// Note: ownership.js imports audit from this module; provide a compatible function
module.exports.logActivity = async (userId, action, entity, details) => {
  try { await prisma.orm.public.ActivityLog.create({ userId, action, entity, details }); } catch (e) {}
};

const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, adminOnly } = require('../auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const rows = await prisma.category.findMany({
    include: { _count: { select: { tools: true } } },
    orderBy: { name: 'asc' }
  });
  res.json(rows.map(c => ({
    id: c.id, name: c.name, icon: c.icon, created_at: c.createdAt, updated_at: c.updatedAt,
    tool_count: c._count.tools
  })));
});

router.post('/', authMiddleware, adminOnly, async (req, res) => {
  const { name, icon } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Category name is required.' });
  try {
    const row = await prisma.category.create({ data: { name: String(name).trim(), icon: String(icon || '📦').trim() || '📦' } });
    const { audit } = require('./ownership');
    audit(req.user.id, 'create', 'category', row.id, `Created category ${row.name}`, req.ip);
    res.status(201).json({ id: row.id, name: row.name, icon: row.icon, created_at: row.createdAt, updated_at: row.updatedAt });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
  const icon = req.body?.icon !== undefined ? String(req.body.icon).trim() : existing.icon;
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  try {
    const row = await prisma.category.update({ where: { id }, data: { name, icon: icon || existing.icon } });
    const { audit } = require('./ownership');
    audit(req.user.id, 'update', 'category', id, `Updated category ${name}`, req.ip);
    res.json({ id: row.id, name: row.name, icon: row.icon, created_at: row.createdAt, updated_at: row.updatedAt });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Category not found.' });
  const toolCount = await prisma.tool.count({ where: { categoryId: id } });
  const reassign = req.body?.reassign_category_id ? Number(req.body.reassign_category_id) : null;
  if (toolCount > 0) {
    if (!reassign) return res.status(400).json({ error: 'Category still has tools. Reassign them first.' });
    const target = await prisma.category.findUnique({ where: { id: reassign } });
    if (!target) return res.status(400).json({ error: 'Reassign target category not found.' });
    await prisma.$transaction([
      prisma.tool.updateMany({ where: { categoryId: id }, data: { categoryId: reassign } }),
      prisma.category.delete({ where: { id } })
    ]);
  } else {
    await prisma.category.delete({ where: { id } });
  }
  const { audit } = require('./ownership');
  audit(req.user.id, 'delete', 'category', id, `Deleted category ${existing.name}`, req.ip);
  res.json({ ok: true });
});

module.exports = router;
module.exports.audit = async (userId, action, entity, details) => {
  try { await prisma.auditLog.create({ data: { userId, action, entity, details } }); } catch (e) {}
};
// Note: ownership.js imports audit from this module; provide a compatible function
module.exports.logActivity = async (userId, action, entity, details) => {
  try { await prisma.activityLog.create({ data: { userId, action, entity, details } }); } catch (e) {}
};

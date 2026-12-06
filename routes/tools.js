const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, adminOnly } = require('../auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const { search, category } = req.query;
  const where = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { category: { name: { contains: search, mode: 'insensitive' } } }
    ];
  }
  if (category && category !== 'All') {
    where.category = { name: category };
  }
  const tools = await prisma.tool.findMany({
    where,
    include: { category: true },
    orderBy: { name: 'asc' }
  });
  res.json(tools.map(t => ({
    id: t.id,
    name: t.name,
    category: t.category.name,
    category_id: t.categoryId,
    category_icon: t.category.icon,
    emoji: t.emoji,
    total: t.total,
    available: t.available,
    created_at: t.createdAt,
    updated_at: t.updatedAt
  })));
});

router.post('/', authMiddleware, adminOnly, async (req, res) => {
  const { name, category_id, category, emoji, total, available } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Tool name is required.' });
  let cid = category_id;
  if (!cid && category) {
    const c = await prisma.category.findUnique({ where: { name: String(category).trim() } });
    if (!c) return res.status(400).json({ error: 'Category not found.' });
    cid = c.id;
  }
  if (!cid) return res.status(400).json({ error: 'Category is required.' });
  const cat = await prisma.category.findUnique({ where: { id: Number(cid) } });
  if (!cat) return res.status(400).json({ error: 'Category not found.' });
  const tTotal = total !== undefined ? Number(total) : 0;
  const tAvail = available !== undefined ? Number(available) : tTotal;
  if (!Number.isInteger(tTotal) || tTotal < 0) return res.status(400).json({ error: 'Total must be a non-negative integer.' });
  if (!Number.isInteger(tAvail) || tAvail < 0) return res.status(400).json({ error: 'Available must be a non-negative integer.' });
  if (tAvail > tTotal) return res.status(400).json({ error: 'Available cannot exceed total.' });
  try {
    const tool = await prisma.tool.create({
      data: { name: String(name).trim(), categoryId: Number(cid), emoji: emoji ? String(emoji).trim() : null, total: tTotal, available: tAvail },
      include: { category: true }
    });
    const { audit } = require('./ownership');
    audit(req.user.id, 'create', 'tool', tool.id, `Created tool ${name}`, req.ip);
    res.status(201).json({
      id: tool.id, name: tool.name, category: tool.category.name, category_id: tool.categoryId,
      category_icon: tool.category.icon, emoji: tool.emoji, total: tool.total, available: tool.available,
      created_at: tool.createdAt, updated_at: tool.updatedAt
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.tool.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Tool not found.' });
  const { name, category_id, category, emoji, total, available } = req.body || {};
  const newName = name !== undefined ? String(name).trim() : existing.name;
  if (!newName) return res.status(400).json({ error: 'Tool name is required.' });
  let cid = existing.categoryId;
  if (category_id !== undefined) cid = Number(category_id);
  if (category !== undefined) {
    const c = await prisma.category.findUnique({ where: { name: String(category).trim() } });
    if (!c) return res.status(400).json({ error: 'Category not found.' });
    cid = c.id;
  }
  const cat = await prisma.category.findUnique({ where: { id: Number(cid) } });
  if (!cat) return res.status(400).json({ error: 'Category not found.' });
  const newEmoji = emoji !== undefined ? (String(emoji).trim() || null) : existing.emoji;
  let newTotal = total !== undefined ? Number(total) : existing.total;
  let newAvail = available !== undefined ? Number(available) : existing.available;
  if (!Number.isInteger(newTotal) || newTotal < 0) return res.status(400).json({ error: 'Total must be a non-negative integer.' });
  if (!Number.isInteger(newAvail) || newAvail < 0) return res.status(400).json({ error: 'Available must be a non-negative integer.' });
  const borrowed = existing.total - existing.available;
  if (newTotal < borrowed) return res.status(400).json({ error: 'Total cannot be less than currently borrowed quantity.' });
  if (total !== undefined && available === undefined) {
    newAvail = newTotal - borrowed;
  } else if (total !== undefined && available !== undefined && Number(available) === existing.available) {
    newAvail = newTotal - borrowed;
  }
  if (newAvail > newTotal) newAvail = newTotal;
  if (newAvail < 0) newAvail = 0;

  const tool = await prisma.tool.update({
    where: { id },
    data: { name: newName, categoryId: Number(cid), emoji: newEmoji, total: newTotal, available: newAvail },
    include: { category: true }
  });
  const { audit } = require('./ownership');
  audit(req.user.id, 'update', 'tool', tool.id, `Updated tool ${newName}`, req.ip);
  res.json({
    id: tool.id, name: tool.name, category: tool.category.name, category_id: tool.categoryId,
    category_icon: tool.category.icon, emoji: tool.emoji, total: tool.total, available: tool.available,
    created_at: tool.createdAt, updated_at: tool.updatedAt
  });
});

router.delete('/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.tool.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Tool not found.' });

  const outstanding = await prisma.borrowingItem.aggregate({
    where: { toolId: id },
    _sum: { quantity: true, returnedQty: true }
  });
  const outQty = (outstanding._sum.quantity || 0) - (outstanding._sum.returnedQty || 0);
  if (outQty > 0) return res.status(400).json({ error: 'Return all borrowed units before removing this tool.' });

  const ref = await prisma.borrowingItem.count({ where: { toolId: id } });
  if (ref > 0) return res.status(400).json({ error: 'Cannot remove a tool with borrowing history. Keep it for records.' });

  await prisma.tool.delete({ where: { id } });
  const { audit } = require('./ownership');
  audit(req.user.id, 'delete', 'tool', id, `Deleted tool ${existing.name}`, req.ip);
  res.json({ ok: true });
});

module.exports = router;

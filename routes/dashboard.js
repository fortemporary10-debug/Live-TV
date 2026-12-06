const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, adminOnly } = require('../auth');

const router = express.Router();

router.get('/', authMiddleware, adminOnly, async (req, res) => {
  const totalTools = await prisma.tool.count();
  const tools = await prisma.tool.findMany();
  const totalUnits = tools.reduce((a, t) => a + t.total, 0);
  const availableUnits = tools.reduce((a, t) => a + t.available, 0);
  const borrowedUnits = totalUnits - availableUnits;
  const activeBorrowings = await prisma.borrowing.count({ where: { status: { not: 'returned' } } });
  const returnedBorrowings = await prisma.borrowing.count({ where: { status: 'returned' } });
  const totalBorrowings = await prisma.borrowing.count();
  const categories = await prisma.category.count();
  const pendingReturns = await prisma.borrowingItem.aggregate({
    where: { borrowing: { status: { not: 'returned' } } },
    _sum: { quantity: true, returnedQty: true }
  });
  const pendingQty = (pendingReturns._sum.quantity || 0) - (pendingReturns._sum.returnedQty || 0);

  const recent = await prisma.borrowing.findMany({ orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }], take: 8 });
  const recentActivity = await Promise.all(recent.map(async (b) => {
    const items = await prisma.borrowingItem.findMany({
      where: { borrowingId: b.id },
      include: { tool: { include: { category: true } } }
    });
    return {
      id: b.id, borrower_name: b.borrowerName, team: b.team, contact: b.contact, purpose: b.purpose,
      status: b.status, borrowed_at: b.borrowedAt, returned_at: b.returnedAt,
      items: items.map(i => ({ quantity: i.quantity, returned_qty: i.returnedQty, name: i.tool.name, emoji: i.tool.emoji, category: i.tool.category.name }))
    };
  }));

  res.json({ totalTools, totalUnits, availableUnits, borrowedUnits, activeBorrowings, returnedBorrowings, totalBorrowings, categories, pendingReturns: pendingQty, recentActivity });
});

router.get('/reports', authMiddleware, adminOnly, async (req, res) => {
  const borrowings = await prisma.borrowing.findMany();
  const byTeamMap = {};
  for (const b of borrowings) byTeamMap[b.team] = (byTeamMap[b.team] || 0) + 1;
  const byTeam = Object.entries(byTeamMap).map(([team, count]) => ({ team, count })).sort((a, b) => b.count - a.count);

  const categories = await prisma.category.findMany({ include: { tools: { include: { borrowingItems: true } } } });
  const byCategory = categories.map(c => ({
    category: c.name, icon: c.icon,
    qty: c.tools.reduce((a, t) => a + t.borrowingItems.reduce((b, bi) => b + bi.quantity, 0), 0)
  })).sort((a, b) => b.qty - a.qty);

  const tools = await prisma.tool.findMany({ include: { category: true, borrowingItems: true } });
  const topTools = tools.map(t => ({
    name: t.name, emoji: t.emoji, category: t.category.name,
    qty: t.borrowingItems.reduce((a, bi) => a + bi.quantity, 0)
  })).sort((a, b) => b.qty - a.qty).slice(0, 8);

  const now = new Date();
  const thisMonth = borrowings.filter(b => {
    const d = new Date(b.borrowedAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;

  const totalUnits = tools.reduce((a, t) => a + t.total, 0);
  const availableUnits = tools.reduce((a, t) => a + t.available, 0);
  const health = totalUnits > 0 ? Math.round(availableUnits / totalUnits * 100) : 0;

  const trendMap = {};
  for (const b of borrowings) {
    const key = new Date(b.borrowedAt).toISOString().slice(0, 7);
    trendMap[key] = (trendMap[key] || 0) + 1;
  }
  const trend = Object.entries(trendMap).map(([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);

  res.json({ byTeam, byCategory, topTools, thisMonth, health, totalUnits, availableUnits, trend });
});

module.exports = router;

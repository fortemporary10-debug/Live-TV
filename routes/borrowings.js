const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, adminOnly } = require('../auth');
const email = require('../email');

const router = express.Router();

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const map = new Map();
  for (const it of items) {
    const toolId = Number(it.tool_id ?? it.toolId ?? it.id);
    const qty = Number(it.quantity ?? it.qty);
    if (!Number.isInteger(toolId) || toolId <= 0) return null;
    if (!Number.isInteger(qty) || qty <= 0) return null;
    map.set(toolId, (map.get(toolId) || 0) + qty);
  }
  return Array.from(map.entries()).map(([tool_id, quantity]) => ({ tool_id, quantity }));
}

async function getBorrowing(id) {
  const b = await prisma.borrowing.findUnique({ where: { id } });
  if (!b) return null;
  const items = await prisma.borrowingItem.findMany({
    where: { borrowingId: id },
    include: { tool: { include: { category: true } } }
  });
  return {
    id: b.id, borrower_name: b.borrowerName, team: b.team, contact: b.contact, purpose: b.purpose,
    status: b.status, borrowed_at: b.borrowedAt, returned_at: b.returnedAt, email_status: b.emailStatus, email_error: b.emailError,
    items: items.map(i => ({
      tool_id: i.toolId, quantity: i.quantity, returned_qty: i.returnedQty,
      name: i.tool.name, emoji: i.tool.emoji, category_id: i.tool.categoryId,
      category: i.tool.category.name, category_icon: i.tool.category.icon,
      available_stock: i.tool.available
    }))
  };
}

router.post('/', async (req, res) => {
  const { borrower_name, team, contact, purpose, items } = req.body || {};
  if (!borrower_name || !String(borrower_name).trim()) return res.status(400).json({ error: 'Full name is required.' });
  if (!team || !String(team).trim()) return res.status(400).json({ error: 'Team is required.' });
  const norm = normalizeItems(items);
  if (!norm) return res.status(400).json({ error: 'Select at least one tool with a valid quantity.' });

  const name = String(borrower_name).trim();
  const teamStr = String(team).trim();
  const contactStr = contact ? String(contact).trim() : null;
  const purposeStr = purpose ? String(purpose).trim() : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const toolRows = [];
      for (const it of norm) {
        const tool = await tx.tool.findUnique({ where: { id: it.tool_id } });
        if (!tool) throw new Error('One of the selected tools no longer exists.');
        if (it.quantity > tool.available) throw new Error(`Not enough stock for selected tool. Available: ${tool.available}.`);
        toolRows.push({ tool, qty: it.quantity });
      }
      const borrowing = await tx.borrowing.create({
        data: { borrowerName: name, team: teamStr, contact: contactStr, purpose: purposeStr, status: 'borrowed' }
      });
      for (const { tool, qty } of toolRows) {
        await tx.borrowingItem.create({ data: { borrowingId: borrowing.id, toolId: tool.id, quantity: qty } });
        await tx.tool.update({ where: { id: tool.id }, data: { available: tool.available - qty } });
      }
      return borrowing.id;
    }, { timeout: 30000 });

    const borrowing = await getBorrowing(result);
    // Send email notification
    const recipients = await prisma.emailRecipient.findMany({ where: { active: 1 }, select: { email: true } });
    let toList = recipients.map(r => r.email);
    if (toList.length === 0) {
      const fallbackSetting = await prisma.setting.findUnique({ where: { key: 'email_address' } });
      const fallback = fallbackSetting ? String(fallbackSetting.value || '').trim() : '';
      if (fallback) toList.push(fallback);
    }
    const orgSetting = await prisma.setting.findUnique({ where: { key: 'org_notification_email' } });
    const orgEmail = orgSetting ? String(orgSetting.value || '').trim() : '';
    if (orgEmail && !toList.includes(orgEmail)) toList.push(orgEmail);

    if (toList.length > 0) {
      const formatSetting = await prisma.setting.findUnique({ where: { key: 'borrow_email_format' } });
      const format = formatSetting ? String(formatSetting.value || 'professional') : 'professional';
      const subject = 'New Tool Borrowing Request – SAE RIT';
      const formatted = email.formatBorrowEmail(borrowing, format);
      email.sendMail(toList.join(','), subject, formatted.text, formatted.html).then((r) => {
        if (r.ok) prisma.borrowing.update({ where: { id: result }, data: { emailStatus: 'sent', emailError: null } }).catch(() => {});
        else prisma.borrowing.update({ where: { id: result }, data: { emailStatus: 'failed', emailError: r.reason || 'Unknown error' } }).catch(() => {});
      }).catch((e) => {
        prisma.borrowing.update({ where: { id: result }, data: { emailStatus: 'failed', emailError: e.message } }).catch(() => {});
      });
    } else {
      await prisma.borrowing.update({ where: { id: result }, data: { emailStatus: 'skipped' } });
    }
    res.status(201).json(borrowing);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Failed to submit borrowing request.' });
  }
});

router.get('/', authMiddleware, adminOnly, async (req, res) => {
  const { search, status, team } = req.query;
  const where = {};
  if (search) {
    where.OR = [
      { borrowerName: { contains: search, mode: 'insensitive' } },
      { team: { contains: search, mode: 'insensitive' } }
    ];
  }
  if (status && status !== 'All') where.status = status;
  if (team && team !== 'All') where.team = team;

  const rows = await prisma.borrowing.findMany({ where, orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }] });
  const result = await Promise.all(rows.map(async (b) => {
    const items = await prisma.borrowingItem.findMany({
      where: { borrowingId: b.id },
      include: { tool: { include: { category: true } } }
    });
    return {
      id: b.id, borrower_name: b.borrowerName, team: b.team, contact: b.contact, purpose: b.purpose,
      status: b.status, borrowed_at: b.borrowedAt, returned_at: b.returnedAt,
      email_status: b.emailStatus, email_error: b.emailError,
      items: items.map(i => ({
        tool_id: i.toolId, quantity: i.quantity, returned_qty: i.returnedQty,
        name: i.tool.name, emoji: i.tool.emoji, category_id: i.tool.categoryId,
        category: i.tool.category.name, category_icon: i.tool.category.icon,
        available_stock: i.tool.available
      }))
    };
  }));
  res.json(result);
});

router.get('/:id', authMiddleware, adminOnly, async (req, res) => {
  const b = await getBorrowing(Number(req.params.id));
  if (!b) return res.status(404).json({ error: 'Borrowing not found.' });
  res.json(b);
});

router.post('/returns', authMiddleware, adminOnly, async (req, res) => {
  const { borrowing_id, items } = req.body || {};
  const bid = Number(borrowing_id);
  const borrowing = await prisma.borrowing.findUnique({ where: { id: bid } });
  if (!borrowing) return res.status(404).json({ error: 'Borrowing record not found.' });
  const norm = normalizeItems(items);
  if (!norm) return res.status(400).json({ error: 'Select at least one tool to return with a valid quantity.' });

  try {
    await prisma.$transaction(async (tx) => {
      for (const it of norm) {
        const bi = await tx.borrowingItem.findUnique({ where: { borrowingId_toolId: { borrowingId: bid, toolId: it.tool_id } } });
        if (!bi) throw new Error('Selected tool is not part of this borrowing record.');
        const remaining = bi.quantity - bi.returnedQty;
        if (it.quantity > remaining) throw new Error(`Cannot return more than borrowed (remaining ${remaining}).`);
        await tx.borrowingItem.update({ where: { id: bi.id }, data: { returnedQty: bi.returnedQty + it.quantity } });
        await tx.tool.update({ where: { id: it.tool_id }, data: { available: { increment: it.quantity } } });
        await tx.returnEvent.create({ data: { borrowingId: bid, toolId: it.tool_id, quantity: it.quantity } });
      }
      const allItems = await tx.borrowingItem.findMany({ where: { borrowingId: bid } });
      const allReturned = allItems.every(x => x.returnedQty >= x.quantity);
      const anyReturned = allItems.some(x => x.returnedQty > 0);
      let status = borrowing.status;
      if (allReturned) status = 'returned';
      else if (anyReturned) status = 'partially_returned';
      const returnedAt = allReturned ? new Date() : borrowing.returnedAt;
      await tx.borrowing.update({ where: { id: bid }, data: { status, returnedAt } });
    }, { timeout: 30000 });
    const { logActivity } = require('./categories');
    logActivity(req.user.id, 'return', 'borrowing', `Processed return for borrowing #${bid}`);
    const updated = await getBorrowing(bid);
    res.json(updated);
  } catch (e) {
    res.status(400).json({ error: e.message || 'Failed to record return.' });
  }
});

module.exports = router;
module.exports.getBorrowing = getBorrowing;

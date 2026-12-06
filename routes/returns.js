const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { prisma } = require('../db');
const { authMiddleware, adminOnly } = require('../auth');

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, 'return_' + unique + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max per photo
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) cb(null, true);
    else cb(new Error('Only image files (jpg, jpeg, png, webp) are allowed.'));
  }
});

// Serve uploaded photos statically
router.use('/uploads', express.static(uploadsDir));

// ---- Public: Student looks up their borrowing by ID or name + team ----
router.get('/lookup', async (req, res) => {
  const borrowerId = req.query.borrower_id ? Number(req.query.borrower_id) : null;
  const name = req.query.name ? String(req.query.name).trim() : null;
  const team = req.query.team ? String(req.query.team).trim() : null;

  if (!borrowerId && (!name || !team)) {
    return res.status(400).json({ error: 'Provide a borrower ID, or name and team.' });
  }

  let borrowing;
  if (borrowerId) {
    borrowing = await prisma.borrowing.findUnique({
      where: { id: borrowerId },
      include: { items: { include: { tool: true } } }
    });
  } else {
    borrowing = await prisma.borrowing.findFirst({
      where: {
        borrowerName: { equals: name, mode: 'insensitive' },
        team: { equals: team, mode: 'insensitive' },
        status: { not: 'returned' }
      },
      include: { items: { include: { tool: true } } },
      orderBy: { borrowedAt: 'desc' }
    });
  }

  if (!borrowing) {
    return res.status(404).json({ error: 'No active borrowing found with those details.' });
  }

  res.json({
    id: borrowing.id,
    borrower_name: borrowing.borrowerName,
    team: borrowing.team,
    contact: borrowing.contact,
    status: borrowing.status,
    borrowed_at: borrowing.borrowedAt,
    items: borrowing.items.map(i => ({
      tool_id: i.toolId,
      name: i.tool.name,
      emoji: i.tool.emoji,
      quantity: i.quantity,
      returned_qty: i.returnedQty,
      outstanding: i.quantity - i.returnedQty
    }))
  });
});

// ---- Public: Student submits a return with photos ----
router.post('/', upload.array('photos', 10), async (req, res) => {
  try {
    const borrowerId = req.body.borrower_id ? Number(req.body.borrower_id) : null;
    const borrowerName = req.body.borrower_name ? String(req.body.borrower_name).trim() : null;
    const team = req.body.team ? String(req.body.team).trim() : null;
    const location = req.body.location ? String(req.body.location).trim() : null;
    const toolIds = req.body.tool_ids ? JSON.parse(req.body.tool_ids) : [];
    // toolIds: [{ tool_id, quantity }] - tools the student is returning

    if (!borrowerId && (!borrowerName || !team)) {
      return res.status(400).json({ error: 'Provide a borrower ID, or your name and team.' });
    }
    if (!Array.isArray(toolIds) || toolIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one tool to return.' });
    }

    // Find the borrowing
    let borrowing;
    if (borrowerId) {
      borrowing = await prisma.borrowing.findUnique({ where: { id: borrowerId } });
    } else {
      borrowing = await prisma.borrowing.findFirst({
        where: {
          borrowerName: { equals: borrowerName, mode: 'insensitive' },
          team: { equals: team, mode: 'insensitive' },
          status: { not: 'returned' }
        },
        orderBy: { borrowedAt: 'desc' }
      });
    }

    if (!borrowing) {
      return res.status(404).json({ error: 'No active borrowing record found.' });
    }

    // Verify tools belong to this borrowing
    const items = await prisma.borrowingItem.findMany({
      where: { borrowingId: borrowing.id },
      include: { tool: true }
    });

    const itemMap = new Map(items.map(i => [i.toolId, i]));
    const results = [];

    await prisma.$transaction(async (tx) => {
      for (const t of toolIds) {
        const toolId = Number(t.tool_id);
        const quantity = Number(t.quantity);
        const bi = itemMap.get(toolId);
        if (!bi) throw new Error('Tool is not part of this borrowing record.');
        const remaining = bi.quantity - bi.returnedQty;
        if (quantity > remaining) throw new Error(`Cannot return more than borrowed for ${bi.tool.name}.`);
        if (quantity <= 0) continue;

        // Update returned quantity
        await tx.borrowingItem.update({
          where: { id: bi.id },
          data: { returnedQty: bi.returnedQty + quantity }
        });
        // Restore stock
        await tx.tool.update({
          where: { id: toolId },
          data: { available: { increment: quantity } }
        });
        // Record return event
        await tx.returnEvent.create({
          data: { borrowingId: borrowing.id, toolId, quantity }
        });

        // Handle photo upload for this tool — match by filename pattern tool_<toolId>_*
        const photoFile = req.files && req.files.find(f => {
          return f.filename.startsWith('tool_' + toolId + '_');
        });

        let photoUrl = null;
        if (photoFile) {
          photoUrl = '/uploads/' + photoFile.filename;
          await tx.returnProof.create({
            data: { borrowingId: borrowing.id, toolId, photoUrl, location: location || null }
          });
        }

        results.push({ toolId, toolName: bi.tool.name, quantity, photoUrl });
      }

      // Update borrowing status
      const allItems = await tx.borrowingItem.findMany({ where: { borrowingId: borrowing.id } });
      const allReturned = allItems.every(x => x.returnedQty >= x.quantity);
      const anyReturned = allItems.some(x => x.returnedQty > 0);
      if (allReturned) {
        await tx.borrowing.update({
          where: { id: borrowing.id },
          data: { status: 'returned', returnedAt: new Date() }
        });
      } else if (anyReturned) {
        await tx.borrowing.update({
          where: { id: borrowing.id },
          data: { status: 'partially_returned' }
        });
      }
    }, { timeout: 30000 });

    res.json({
      ok: true,
      borrowingId: borrowing.id,
      status: borrowing.status,
      message: 'Return submitted successfully. Tools are back in stock.',
      results
    });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Failed to submit return.' });
  }
});

// ---- Admin: List pending returns for review ----
router.get('/pending', authMiddleware, adminOnly, async (req, res) => {
  const borrowings = await prisma.borrowing.findMany({
    where: {
      status: { in: ['borrowed', 'partially_returned'] },
      returnProofs: { some: {} }
    },
    orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }],
    include: {
      items: { include: { tool: true } },
      returnProofs: true
    }
  });

  // Only show borrowings that have return proofs but aren't fully verified/closed
  const pending = borrowings.map(b => ({
    id: b.id,
    borrower_name: b.borrowerName,
    team: b.team,
    contact: b.contact,
    status: b.status,
    borrowed_at: b.borrowedAt,
    items: b.items.map(i => ({
      tool_id: i.toolId,
      name: i.tool.name,
      emoji: i.tool.emoji,
      quantity: i.quantity,
      returned_qty: i.returnedQty,
      outstanding: i.quantity - i.returnedQty,
      proof: b.returnProofs.find(p => p.toolId === i.toolId)
    }))
  }));

  res.json(pending);
});

// ---- Admin: Verify a student-initiated return ----
router.post('/:id/verify', authMiddleware, adminOnly, async (req, res) => {
  const bid = Number(req.params.id);
  const { action, note } = req.body || {}; // action: 'verify' | 'reject'

  const borrowing = await prisma.borrowing.findUnique({ where: { id: bid } });
  if (!borrowing) return res.status(404).json({ error: 'Borrowing not found.' });

  if (action === 'verify') {
    await prisma.borrowing.update({
      where: { id: bid },
      data: { status: 'returned', returnedAt: new Date() }
    });
    res.json({ ok: true, message: 'Return verified and closed.' });
  } else if (action === 'reject') {
    // Flag for follow-up - admin will contact student
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'return_rejected',
        entity: 'borrowing',
        entityId: bid,
        details: note || 'Admin flagged return for follow-up.'
      }
    });
    res.json({ ok: true, message: 'Return flagged for follow-up.' });
  } else {
    res.status(400).json({ error: 'Invalid action.' });
  }
});

module.exports = router;

const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { and } = require('../deps.cjs');
const { prisma } = require('../db.cjs');
const { authMiddleware, adminOnly } = require('../auth.cjs');
const email = require('../email.cjs');
const deps = require('../deps.cjs');

const router = express.Router();

function audit(userId, action, entity, entityId, details, ip) {
  try { prisma.orm.public.AuditLog.create({ userId, action, entity, entityId, details, ipAddress: ip }).catch(() => {}); } catch (e) {}
}

function ownerOnly(req, res, next) {
  if (!req.user || req.user.role !== 'owner') return res.status(403).json({ error: 'Only the current owner can perform this action.' });
  next();
}

function generateToken() {
  const raw = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

router.get('/current', authMiddleware, async (req, res) => {
  const owner = await prisma.orm.public.User.where({ role: 'owner' }).first();
  if (!owner) return res.json(null);
  res.json({ id: owner.id, username: owner.username, display_name: owner.displayName, role: owner.role, active: owner.active, created_at: owner.createdAt });
});

router.get('/admins', authMiddleware, adminOnly, async (req, res) => {
  const rows = await prisma.orm.public.User.orderBy((u) => u.createdAt.asc()).all();
  res.json(rows.map(u => ({ id: u.id, username: u.username, display_name: u.displayName, role: u.role, active: u.active, created_at: u.createdAt })));
});

router.put('/admins/:id', authMiddleware, ownerOnly, async (req, res) => {
  const id = Number(req.params.id);
  const user = await prisma.orm.public.User.first({ id });
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const role = req.body?.role !== undefined ? req.body.role : user.role;
  const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : user.active;
  if (user.role === 'owner' && req.user.id !== id) return res.status(400).json({ error: 'Cannot modify the current owner.' });
  await prisma.orm.public.User.where({ id }).update({ role, active });
  audit(req.user.id, 'update', 'user', id, `Updated role=${role} active=${active}`, req.ip);
  const updated = await prisma.orm.public.User.first({ id });
  res.json({ id: updated.id, username: updated.username, display_name: updated.displayName, role: updated.role, active: updated.active, created_at: updated.createdAt });
});

router.delete('/admins/:id', authMiddleware, ownerOnly, async (req, res) => {
  const id = Number(req.params.id);
  const user = await prisma.orm.public.User.first({ id });
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.role === 'owner') return res.status(400).json({ error: 'Cannot deactivate the current owner.' });
  await prisma.orm.public.User.where({ id }).update({ active: 0 });
  audit(req.user.id, 'deactivate', 'user', id, `Deactivated ${user.username}`, req.ip);
  res.json({ ok: true });
});

router.get('/transfers', authMiddleware, adminOnly, async (req, res) => {
  const rows = await prisma.orm.public.OwnershipTransfer.orderBy((t) => t.createdAt.desc()).all();
  res.json(rows.map(t => ({
    id: t.id, from_user_id: t.fromUserId, to_user_id: t.toUserId, to_name: t.toName, to_email: t.toEmail,
    to_contact: t.toContact, status: t.status, expires_at: t.expiresAt, created_at: t.createdAt,
    accepted_at: t.acceptedAt, confirmed_at: t.confirmedAt, completed_at: t.completedAt
  })));
});

router.get('/transfers/:id', authMiddleware, adminOnly, async (req, res) => {
  const t = await prisma.orm.public.OwnershipTransfer.first({ id: Number(req.params.id) });
  if (!t) return res.status(404).json({ error: 'Transfer not found.' });
  res.json({
    id: t.id, from_user_id: t.fromUserId, to_user_id: t.toUserId, to_name: t.toName, to_email: t.toEmail,
    to_contact: t.toContact, status: t.status, expires_at: t.expiresAt, created_at: t.createdAt,
    accepted_at: t.acceptedAt, confirmed_at: t.confirmedAt, completed_at: t.completedAt
  });
});

router.post('/invite', authMiddleware, ownerOnly, async (req, res) => {
  const { to_name, to_email, to_contact } = req.body || {};
  if (!to_name || !to_email) return res.status(400).json({ error: 'Name and email are required.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to_email))) return res.status(400).json({ error: 'Invalid email format.' });

  const existing = await prisma.orm.public.User.where({ username: String(to_email).trim(), active: 1 }).first();
  if (existing) return res.status(400).json({ error: 'This email already belongs to an active administrator.' });

  const { raw, hash } = generateToken();
  const expires = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const owner = await prisma.orm.public.User.where({ role: 'owner' }).first();
  const transfer = await prisma.orm.public.OwnershipTransfer.create({
    fromUserId: owner.id, toName: String(to_name).trim(), toEmail: String(to_email).trim().toLowerCase(),
    toContact: to_contact ? String(to_contact).trim() : null, tokenHash: hash, status: 'pending',
    expiresAt: expires, initiatedBy: req.user.id
  });

  const toEmail = String(to_email).trim();
  const inviteUrl = (process.env.BASE_URL || 'https://a7en57n6cw79o2tctz1crcov.ewr.prisma.build') + '/?invite=' + raw;
  const subject = 'SAE RIT - Ownership Transfer Invitation';
  const text = `Hello ${to_name},\n\nThe current SAE RIT Tools In-charge has nominated you to take over the administration of the SAE RIT Tool Management System.\n\nTransfer Details:\nCurrent Owner: ${owner.displayName}\nIncoming Owner: ${to_name}\nOrganisation: SAE RIT\nInvitation Date: ${new Date().toISOString().slice(0,19).replace('T',' ')}\nStatus: Awaiting Acceptance\n\nAccept the invitation here: ${inviteUrl}\n\nThis invitation expires in 48 hours and can only be used once.\n\nIf you were not expecting this invitation, contact the current SAE RIT Tools In-charge.\n\nSAE RIT Tool Management System\nAutomated system notification.`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#172033;"><div style="background:#2563eb;color:#fff;padding:20px;text-align:center;border-radius:8px 8px 0 0;"><h1 style="margin:0;font-size:22px;">SAE RIT</h1><p style="margin:4px 0 0;font-size:13px;opacity:.9;">TOOL MANAGEMENT SYSTEM</p></div><div style="padding:24px;background:#fff;border:1px solid #e6ebf3;border-top:none;border-radius:0 0 8px 8px;"><h2 style="color:#2563eb;margin:0 0 12px;">You're Invited to Take Ownership!</h2><p>Hello ${esc(to_name)},</p><p>The current SAE RIT Tools In-charge has nominated you to take over the administration of the SAE RIT Tool Management System.</p><h3 style="color:#2563eb;margin:16px 0 8px;">Transfer Details</h3><table style="width:100%;border-collapse:collapse;margin:0 0 16px;"><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;width:140px;">Current Owner</td><td style="padding:6px 8px;">${esc(owner.displayName)}</td></tr><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Incoming Owner</td><td style="padding:6px 8px;">${esc(to_name)}</td></tr><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Organisation</td><td style="padding:6px 8px;">SAE RIT</td></tr><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Invitation Status</td><td style="padding:6px 8px;">Awaiting Acceptance</td></tr></table><div style="text-align:center;margin:20px 0;"><a href="${inviteUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;">Accept Ownership Invitation</a></div><p style="color:#718096;font-size:12px;">You do not need the previous owner's Gmail password or Google App Password.</p><hr style="border:none;border-top:1px solid #e6ebf3;margin:16px 0;"><p style="color:#718096;font-size:12px;margin:0;"><strong>Security notice:</strong> This invitation is intended only for the invited email address. It expires after 48 hours, can be used only once, and must not be forwarded.</p></div></div>`;
  const mailResult = await email.sendMail(toEmail, subject, text, html);
  if (!mailResult.ok) {
    await prisma.orm.public.OwnershipTransfer.where({ id: transfer.id }).update({ status: 'email_failed' });
    audit(req.user.id, 'email_failed', 'ownership_transfer', transfer.id, 'Invitation email failed: ' + (mailResult.reason || 'unknown'), req.ip);
    return res.status(500).json({ ok: false, transfer_id: transfer.id, error: 'Invitation created but email delivery failed: ' + (mailResult.reason || 'unknown') });
  }
  audit(req.user.id, 'create', 'ownership_transfer', transfer.id, `Invited ${to_name} (${to_email})`, req.ip);
  res.status(201).json({ ok: true, transfer_id: transfer.id, message: 'Invitation sent.' });
});

router.post('/accept', async (req, res) => {
  const { token, email: acceptEmail, username, password, display_name } = req.body || {};
  if (!token || !password) return res.status(400).json({ error: 'Token and password are required.' });
  if (!username) return res.status(400).json({ error: 'Username is required.' });
  if (String(password).length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
  const transfer = await prisma.orm.public.OwnershipTransfer.where({ tokenHash }).first();
  if (!transfer) return res.status(404).json({ error: 'Invalid invitation token.' });
  if (transfer.status !== 'pending') return res.status(400).json({ error: 'This invitation has already been used or cancelled.' });
  const now = new Date();
  if (new Date(transfer.expiresAt) < now) {
    await prisma.orm.public.OwnershipTransfer.where({ id: transfer.id }).update({ status: 'expired' });
    return res.status(400).json({ error: 'This invitation has expired.' });
  }
  if (acceptEmail && String(acceptEmail).trim().toLowerCase() !== transfer.toEmail) {
    return res.status(400).json({ error: 'Email does not match the invitation recipient.' });
  }

  const existingEmail = await prisma.orm.public.User.where({ username: transfer.toEmail }).first();
  if (existingEmail) return res.status(400).json({ error: 'An account with this email already exists.' });

  const existingUser = await prisma.orm.public.User.where({ username: String(username).trim() }).first();
  if (existingUser) return res.status(400).json({ error: 'Username is already taken. Please choose another.' });

  const hash = bcrypt.hashSync(String(password), 10);
  const newUser = await prisma.orm.public.User.create({
    username: String(username).trim(), passwordHash: hash, displayName: display_name ? String(display_name).trim() : transfer.toName, role: 'admin', active: 1
  });

  await prisma.orm.public.OwnershipTransfer.where({ id: transfer.id }).update({ status: 'accepted', toUserId: newUser.id, acceptedAt: now });
  audit(null, 'accept', 'ownership_transfer', transfer.id, `Accepted by ${transfer.toEmail}`, req.ip);
  res.json({ ok: true, message: 'Invitation accepted. Awaiting owner confirmation.', transfer_id: transfer.id });
});

router.post('/reject', async (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ error: 'Token required.' });
  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
  const transfer = await prisma.orm.public.OwnershipTransfer.where({ tokenHash }).first();
  if (!transfer) return res.status(404).json({ error: 'Invalid token.' });
  if (transfer.status !== 'pending' && transfer.status !== 'accepted') return res.status(400).json({ error: 'Cannot reject this transfer.' });
  await prisma.orm.public.OwnershipTransfer.where({ id: transfer.id }).update({ status: 'rejected' });
  audit(null, 'reject', 'ownership_transfer', transfer.id, 'Rejected by invitee', req.ip);
  res.json({ ok: true, message: 'Transfer rejected.' });
});

router.post('/confirm', authMiddleware, ownerOnly, async (req, res) => {
  const { transfer_id } = req.body || {};
  const transfer = await prisma.orm.public.OwnershipTransfer.first({ id: Number(transfer_id) });
  if (!transfer) return res.status(404).json({ error: 'Transfer not found.' });
  if (transfer.status !== 'accepted') return res.status(400).json({ error: 'Transfer must be accepted by the new owner first.' });

  const now = new Date();
  await prisma.transaction(async (tx) => {
    await tx.orm.public.User.where({ id: transfer.fromUserId }).update({ role: 'admin' });
    await tx.orm.public.User.where({ id: transfer.toUserId }).update({ role: 'owner' });
    await tx.orm.public.OwnershipTransfer.where({ id: transfer.id }).update({ status: 'completed', confirmedAt: now, completedAt: now });
  });

  // Fetch new owner details
  const newOwner = await prisma.orm.public.User.first({ id: transfer.toUserId });
  const oldOwner = await prisma.orm.public.User.first({ id: transfer.fromUserId });

  // Transfer notification recipients: remove old owner's personal email, add new owner's email as primary
  try {
    if (oldOwner) {
      await prisma.orm.public.EmailRecipient.where({ email: oldOwner.username }).updateAll({ active: 0 });
    }
    if (newOwner) {
      const existing = await prisma.orm.public.EmailRecipient.where({ email: newOwner.username }).first();
      if (!existing) {
        await prisma.orm.public.EmailRecipient.create({ email: newOwner.username, recipientType: 'primary', active: 1, addedBy: transfer.toUserId });
      } else {
        await prisma.orm.public.EmailRecipient.where({ email: newOwner.username }).update({ active: 1, recipientType: 'primary' });
      }
    }
  } catch (e) { console.error('Recipient transfer failed:', e.message); }

  // Send ownership transfer confirmation email to the new owner
  try {
    if (newOwner) {
      const newOwnerEmail = newOwner.username;
      const newOwnerName = newOwner.displayName || newOwner.username;
      const oldOwnerName = oldOwner ? oldOwner.displayName : 'SAE Tools In-charge';
      const subject = 'SAE RIT - Ownership Transfer Completed';
      const text = `Hello ${newOwnerName},\n\nThe ownership of the SAE RIT Tool Management System has been transferred to you.\n\nYou are now the Tools In-charge (Owner) of the system.\n\nTransferred from: ${oldOwnerName}\nTransferred to: ${newOwnerName}\nTransfer completed: ${new Date().toISOString().slice(0,19).replace('T',' ')}\n\nYou will now receive all OTP notifications, borrowing request emails, and system notifications at this email address: ${newOwnerEmail}\n\nSAE RIT Tool Management System\nAutomated system notification.`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#172033;"><div style="background:#2563eb;color:#fff;padding:20px;text-align:center;border-radius:8px 8px 0 0;"><h1 style="margin:0;font-size:22px;">SAE RIT</h1><p style="margin:4px 0 0;font-size:13px;opacity:.9;">TOOL MANAGEMENT SYSTEM</p></div><div style="padding:24px;background:#fff;border:1px solid #e6ebf3;border-top:none;border-radius:0 0 8px 8px;"><h2 style="color:#2563eb;margin:0 0 12px;">Ownership Transfer Completed</h2><p>Hello ${newOwnerName},</p><p>The ownership of the SAE RIT Tool Management System has been transferred to you. You are now the <strong>Tools In-charge (Owner)</strong> of the system.</p><h3 style="color:#2563eb;margin:16px 0 8px;">Transfer Details</h3><table style="width:100%;border-collapse:collapse;margin:0 0 16px;"><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;width:140px;">Transferred From</td><td style="padding:6px 8px;">${oldOwnerName}</td></tr><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Transferred To</td><td style="padding:6px 8px;">${newOwnerName}</td></tr><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Notification Email</td><td style="padding:6px 8px;">${newOwnerEmail}</td></tr><tr><td style="padding:6px 8px;font-weight:bold;color:#2563eb;">Completed At</td><td style="padding:6px 8px;">${new Date().toISOString().slice(0,19).replace('T',' ')}</td></tr></table><p>You will now receive all OTP notifications, borrowing request emails, and system notifications at ${newOwnerEmail}.</p><div style="text-align:center;margin:20px 0;"><a href="https://a7en57n6cw79o2tctz1crcov.ewr.prisma.build/" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;">View Website</a></div><hr style="border:none;border-top:1px solid #e6ebf3;margin:16px 0;"><p style="color:#718096;font-size:12px;margin:0;">SAE RIT Tool Management System<br>Automated system notification.</p></div></div>`;
      await email.sendMail(newOwnerEmail, subject, text, html).catch(e => console.error('New owner email failed:', e.message));
    }
  } catch (e) { console.error('New owner notification email failed:', e.message); }

  audit(req.user.id, 'confirm', 'ownership_transfer', transfer.id, 'Ownership transferred', req.ip);
  res.json({ ok: true, message: 'Ownership transfer completed.', newOwner: { email: newOwner?.username, name: newOwner?.displayName, contact: newOwner?.toContact || null } });
});

router.post('/cancel', authMiddleware, ownerOnly, async (req, res) => {
  const { transfer_id } = req.body || {};
  await prisma.orm.public.OwnershipTransfer
    .where((t) => and(t.id.eq(Number(transfer_id)), t.status.in(['pending', 'accepted'])))
    .updateAll({ status: 'cancelled' });
  audit(req.user.id, 'cancel', 'ownership_transfer', Number(transfer_id), 'Cancelled', req.ip);
  res.json({ ok: true });
});

router.get('/email-recipients', authMiddleware, adminOnly, async (req, res) => {
  const rows = await prisma.orm.public.EmailRecipient.orderBy((r) => r.createdAt.asc()).all();
  res.json(rows.map(r => ({ id: r.id, email: r.email, recipient_type: r.recipientType, active: r.active, added_by: r.addedBy, created_at: r.createdAt })));
});

router.post('/email-recipients', authMiddleware, adminOnly, async (req, res) => {
  const { email, recipient_type } = req.body || {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) return res.status(400).json({ error: 'Valid email required.' });
  try {
    const row = await prisma.orm.public.EmailRecipient.create({ email: String(email).trim().toLowerCase(), recipientType: recipient_type || 'additional', addedBy: req.user.id });
    res.status(201).json({ id: row.id, email: row.email, recipient_type: row.recipientType, active: row.active, added_by: row.addedBy, created_at: row.createdAt });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/email-recipients/:id', authMiddleware, adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const row = await prisma.orm.public.EmailRecipient.first({ id });
  if (!row) return res.status(404).json({ error: 'Not found.' });
  const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : row.active;
  const type = req.body?.recipient_type !== undefined ? req.body.recipient_type : row.recipientType;
  const updated = await prisma.orm.public.EmailRecipient.where({ id }).update({ active, recipientType: type });
  res.json({ id: updated.id, email: updated.email, recipient_type: updated.recipientType, active: updated.active, added_by: updated.addedBy, created_at: updated.createdAt });
});

router.delete('/email-recipients/:id', authMiddleware, adminOnly, async (req, res) => {
  await prisma.orm.public.EmailRecipient.where({ id: Number(req.params.id) }).delete();
  res.json({ ok: true });
});

router.get('/status/:id', authMiddleware, adminOnly, async (req, res) => {
  const t = await prisma.orm.public.OwnershipTransfer.first({ id: Number(req.params.id) });
  if (!t) return res.status(404).json({ error: 'Transfer not found.' });
  const recCount = await (async () => { const r = await prisma.orm.public.EmailRecipient.where({ active: 1 }).aggregate((a) => ({ n: a.count() })); return r.n; })();
  const orgSetting = await prisma.orm.public.Setting.first({ key: 'smtp_host' });
  const hasSmtp = !!(orgSetting && orgSetting.value);
  const stages = [
    { name: 'Invitation Created', done: true, at: t.createdAt, desc: 'Transfer request created by current owner.' },
    { name: 'Invitation Email Sent', done: t.status !== 'email_failed', at: t.createdAt, desc: 'Invitation email delivered to new owner.' },
    { name: 'Email Verified', done: !!t.acceptedAt, at: t.acceptedAt, desc: 'New owner verified email and accepted.' },
    { name: 'Administrator Account Created', done: !!t.toUserId, at: t.acceptedAt, desc: 'New admin account created.' },
    { name: 'Ownership Accepted', done: t.status === 'accepted' || t.status === 'completed', at: t.acceptedAt, desc: 'New owner accepted ownership.' },
    { name: 'Current Owner Confirmation', done: t.status === 'completed', at: t.confirmedAt, desc: 'Current owner confirmed transfer.' },
    { name: 'Email Notifications Configured', done: recCount > 0, at: null, desc: 'New owner configures SMTP and recipients.' },
    { name: 'Ownership Transfer Completed', done: t.status === 'completed', at: t.completedAt, desc: 'Transfer finalized.' },
  ];
  res.json({ transfer: t, stages });
});

router.get('/email-status', authMiddleware, adminOnly, (req, res) => {
  const apiKey = deps.brevoApiKey || '';
  const senderEmail = process.env.BREVO_SENDER_EMAIL || '';
  res.json({
    provider: 'Brevo Transactional Email API',
    configured: !!(apiKey && senderEmail),
    senderEmail: senderEmail || null,
    senderName: process.env.BREVO_SENDER_NAME || 'SAE RIT Tool Management',
    status: (apiKey && senderEmail) ? 'Connected' : 'Awaiting Configuration'
  });
});

router.post('/test-email', authMiddleware, adminOnly, async (req, res) => {
  const to = (req.body && req.body.to) || (await (async () => { const r = await prisma.orm.public.Setting.first({ key: 'email_address' }); return r ? r.value : ''; })());
  if (!to) return res.status(400).json({ error: 'No recipient email configured.' });
  const result = await email.sendMail(to, 'SAE RIT - Test Email', 'This is a test email from SAE RIT Tool Management System. If you received this, email configuration is working correctly.', '<p>This is a test email from <strong>SAE RIT Tool Management System</strong>. If you received this, email configuration is working correctly.</p>');
  if (result.ok) res.json({ ok: true, message: 'Test email sent to ' + to });
  else res.status(500).json({ ok: false, error: result.reason });
});

function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

module.exports = router;
module.exports.audit = audit;
module.exports.logActivity = async (userId, action, entity, details) => {
  try { await prisma.orm.public.ActivityLog.create({ userId, action, entity, details }); } catch (e) {}
};

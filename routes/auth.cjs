const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { prisma } = require('../db.cjs');
const { signToken, COOKIE_NAME, authMiddleware } = require('../auth.cjs');
const email = require('../email.cjs');

const router = express.Router();

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required.' });
  const user = await prisma.orm.public.User.where({ username: String(username).trim() }).first();
  if (!user || !user.active || !bcrypt.compareSync(String(password), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  const token = signToken(user);
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  // In production behind a proxy, NODE_ENV=production implies HTTPS
  const secure = isHttps || (process.env.NODE_ENV === 'production' && !req.headers.host?.includes('localhost'));
  res.cookie(COOKIE_NAME, token, { httpOnly: true, sameSite: 'lax', secure, maxAge: 8 * 60 * 60 * 1000 });
  res.json({ id: user.id, username: user.username, role: user.role });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', authMiddleware, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username, role: req.user.role });
});

router.post('/request-password-otp', authMiddleware, async (req, res) => {
  const settings = await prisma.orm.public.Setting.first({ key: 'email_address' });
  const emailAddr = settings ? String(settings.value || '').trim() : '';
  if (!emailAddr) return res.status(400).json({ error: 'Configure an email address in Admin Settings first.' });

  // Invalidate previous unused OTPs
  await prisma.orm.public.OtpCode
    .where({ userId: req.user.id, purpose: 'password_change', used: 0 })
    .updateAll({ used: 1 });

  const otp = String(crypto.randomInt(100000, 999999));
  const hash = bcrypt.hashSync(otp, 10);
  const expires = new Date(Date.now() + 10 * 60 * 1000);
  await prisma.orm.public.OtpCode.create({ userId: req.user.id, purpose: 'password_change', codeHash: hash, expiresAt: expires });

  const subject = 'SAE RIT Tool Management - Password change OTP';
  const text = `Your one-time password (OTP) for changing the admin password is: ${otp}\n\nThis OTP expires in 10 minutes. If you did not request this, ignore this email.`;
  const result = await email.sendMail(emailAddr, subject, text);
  if (result.ok) {
    return res.json({ ok: true, message: 'OTP sent to ' + emailAddr });
  }
  console.log('DEV OTP for user ' + req.user.id + ': ' + otp + ' (expires ' + expires + ')');
  res.json({ ok: true, message: 'OTP generated. Email not configured, so the OTP was logged to the server console (dev mode).' });
});

router.post('/change-password', authMiddleware, async (req, res) => {
  const { current_password, otp, new_password } = req.body || {};
  if (!current_password || !otp || !new_password) return res.status(400).json({ error: 'Current password, OTP and new password are required.' });
  if (String(new_password).length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });

  const user = await prisma.orm.public.User.first({ id: req.user.id });
  if (!user || !bcrypt.compareSync(String(current_password), user.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  const row = await prisma.orm.public.OtpCode
    .where({ userId: req.user.id, purpose: 'password_change', used: 0 })
    .orderBy((r) => r.id.desc())
    .first();
  if (!row) return res.status(400).json({ error: 'No OTP requested. Request a new OTP first.' });
  const now = new Date();
  if (new Date(row.expiresAt) < now) return res.status(400).json({ error: 'OTP has expired. Request a new OTP.' });
  if (!bcrypt.compareSync(String(otp), row.codeHash)) return res.status(400).json({ error: 'Invalid OTP.' });

  const hash = bcrypt.hashSync(String(new_password), 10);
  await prisma.orm.public.User.where({ id: req.user.id }).update({ passwordHash: hash });
  await prisma.orm.public.OtpCode.where({ id: row.id }).update({ used: 1 });

  const { audit } = require('./ownership.cjs');
  try { audit(req.user.id, 'update', 'user', req.user.id, 'Changed password via OTP', req.ip); } catch (e) {}
  res.json({ ok: true });
});

module.exports = router;

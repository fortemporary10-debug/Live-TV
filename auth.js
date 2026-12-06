const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const COOKIE_NAME = 'sae_admin_token';

function signToken(user) {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
}

function authMiddleware(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

function adminOnly(req, res, next) {
  if (!req.user || !['admin', 'owner', 'org_owner'].includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  next();
}

function ownerOnly(req, res, next) {
  if (!req.user || req.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can perform this action.' });
  next();
}

module.exports = { JWT_SECRET, COOKIE_NAME, signToken, authMiddleware, adminOnly, ownerOnly, cookieParser };

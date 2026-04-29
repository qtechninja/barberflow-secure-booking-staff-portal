const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'barberflow-dev-secret-change-in-production';

function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
}

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const db = req.app.locals.db;
    const user = db.prepare('SELECT id, name, role, isActive FROM users WHERE id = ?').get(payload.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Session invalidated' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireOwner(req, res, next) {
  if (req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Owner access required' });
  }
  next();
}

module.exports = { createToken, authenticate, requireOwner, JWT_SECRET };

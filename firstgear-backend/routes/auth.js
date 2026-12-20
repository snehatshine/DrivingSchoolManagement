const express = require('express');
const bcrypt = require('bcryptjs');
const {
  generateToken,
  verifyToken,
  sanitizeUser,
  DEMO_USERS,
} = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const db = req.app.locals.db;

    // 1. Check real users table first (supports auto-created learner & parent accounts)
    if (db) {
      const dbUser = db
        .prepare('SELECT * FROM users WHERE LOWER(email) = ?')
        .get(normalizedEmail);
      if (dbUser) {
        const valid = await bcrypt.compare(String(password), dbUser.password_hash);
        if (!valid) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }
        const payload = sanitizeUser({
          id: dbUser.id,
          name: dbUser.name,
          role: dbUser.role,
          email: dbUser.email,
          learnerId: dbUser.learner_id || undefined,
          instructorId: dbUser.instructor_id || undefined,
        });
        const token = generateToken(payload);
        return res.json({ user: payload, token });
      }
    }

    // 2. Fallback to demo users
    const userEntry = Object.entries(DEMO_USERS).find(
      ([, u]) => u.email.toLowerCase() === normalizedEmail
    );
    if (!userEntry) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const [role, user] = userEntry;
    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const payload = sanitizeUser({ ...user, role });
    const token = generateToken(payload);
    res.json({ user: payload, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// One-click demo login for judges (no password needed)
router.post('/demo-login', (req, res) => {
  const { role } = req.body || {};
  const user = DEMO_USERS[role];
  if (!user) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  const payload = sanitizeUser({ ...user, role });
  const token = generateToken(payload);
  res.json({ user: payload, token });
});

router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const decoded = verifyToken(authHeader.split(' ')[1]);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  res.json({ user: decoded });
});

module.exports = router;

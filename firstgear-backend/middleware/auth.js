const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET || 'firstgear-demo-secret-2024';
const JWT_EXPIRES = '24h';

// Real bcrypt hash (10 rounds) for demo password 'demo123'
const DEMO_PASSWORD_HASH = bcrypt.hashSync('demo123', 10);

const DEMO_USERS = {
  admin: {
    id: 'U001',
    name: 'Owner',
    role: 'admin',
    email: 'owner@firstgear.com',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  office: {
    id: 'U002',
    name: 'Office Staff',
    role: 'office',
    email: 'office@firstgear.com',
    passwordHash: DEMO_PASSWORD_HASH,
  },
  instructor: {
    id: 'I001',
    name: 'Rajesh Kadam',
    role: 'instructor',
    email: 'rajesh@firstgear.com',
    passwordHash: DEMO_PASSWORD_HASH,
    instructorId: 'I001',
  },
  learner: {
    id: 'L001',
    name: 'Aarav Patil',
    role: 'learner',
    email: 'aarav@example.com',
    passwordHash: DEMO_PASSWORD_HASH,
    learnerId: 'L001',
  },
  parent: {
    id: 'P_L001',
    name: 'Aarav Patil (Parent)',
    role: 'parent',
    email: 'parent@example.com',
    passwordHash: DEMO_PASSWORD_HASH,
    learnerId: 'L001',
  },
};

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    email: user.email,
    ...(user.instructorId ? { instructorId: user.instructorId } : {}),
    ...(user.learnerId ? { learnerId: user.learnerId } : {}),
  };
}

function generateToken(user) {
  return jwt.sign(sanitizeUser(user), JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }
    const decoded = verifyToken(authHeader.split(' ')[1]);
    if (!decoded) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    if (!allowedRoles.includes(decoded.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        required: allowedRoles,
        got: decoded.role,
      });
    }
    req.user = decoded;
    next();
  };
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const decoded = verifyToken(authHeader.split(' ')[1]);
    if (decoded) req.user = decoded;
  }
  next();
}

module.exports = {
  generateToken,
  verifyToken,
  requireRole,
  optionalAuth,
  sanitizeUser,
  DEMO_USERS,
  DEMO_PASSWORD_HASH,
};

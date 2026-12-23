const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const SALT_ROUNDS = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function signToken(user) {
  // Payload key is "id" to match middleware/auth.js, which reads decoded.id
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    role: user.role,
    adminRequest: user.adminRequest,
    points: user.points,
    level: user.level,
  };
}

function parseAge(age) {
  if (age === undefined || age === null || age === '') return undefined;
  const value = Number(age);
  if (!Number.isFinite(value) || value < 1 || value > 120) {
    throw httpError('Age must be a number between 1 and 120', 400);
  }
  return value;
}

const register = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const { password, language } = body;
  const requested = body.requestedRole !== undefined ? body.requestedRole : body.role;

  if (!name || !email || !password) {
    throw httpError('name, email and password are required', 400);
  }
  if (!EMAIL_RE.test(email)) throw httpError('Enter a valid email address', 400);
  if (typeof password !== 'string' || password.length < 6) {
    throw httpError('Password must be at least 6 characters', 400);
  }
  const age = parseAge(body.age);

  if (await User.findOne({ email })) throw httpError('Email already registered', 409);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash,
      age,
      language: typeof language === 'string' && language.trim() ? language.trim() : 'en',
      // Admin is never granted from a client request. Asking for it only files a request.
      role: 'user',
      adminRequest: requested === 'admin' ? 'pending' : 'none',
    });
  } catch (err) {
    if (err && err.code === 11000) throw httpError('Email already registered', 409);
    throw err;
  }

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

const login = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const email = normalizeEmail(body.email);
  const { password } = body;

  if (!email || !password) throw httpError('email and password are required', 400);

  const user = await User.findOne({ email });
  if (!user) throw httpError('Invalid credentials', 401);

  const isMatch = await bcrypt.compare(String(password), user.passwordHash);
  if (!isMatch) throw httpError('Invalid credentials', 401);

  res.status(200).json({ token: signToken(user), user: publicUser(user) });
});

module.exports = { register, login };
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const httpError = require('../utils/httpError');

const sign = user => jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
// Only strings are accepted, which blocks query-operator injection.
const str = v => (typeof v === 'string' ? v.trim() : '');
const pass = v => (typeof v === 'string' ? v : '');

exports.register = async (req, res) => {
  const body = req.body || {};
  const name = str(body.name), username = str(body.username).toLowerCase(), email = str(body.email).toLowerCase();
  const password = pass(body.password);

  if (!name || name.length > 60) throw httpError(400, 'Full name is required (max 60 characters)');
  if (!/^[a-z0-9_]{3,20}$/.test(username)) throw httpError(400, 'Username must be 3-20 letters, numbers or underscores');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, 'Enter a valid email');
  if (password.length < 8 || Buffer.byteLength(password) > 72) throw httpError(400, 'Password must be 8-72 characters');
  if (password !== body.confirmPassword) throw httpError(400, 'Passwords do not match');
  if (await User.exists({ $or: [{ email }, { username }] })) throw httpError(409, 'Email or username already in use');

  const user = await User.create({ name, username, email, password });
  res.status(201).json({ token: sign(user), user });
};

exports.login = async (req, res) => {
  const identifier = str(req.body?.identifier).toLowerCase();
  const password = pass(req.body?.password);
  if (!identifier || !password) throw httpError(400, 'Email/username and password are required');

  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Invalid credentials');
  res.json({ token: sign(user), user });
};

exports.me = (req, res) => res.json({ user: req.user });

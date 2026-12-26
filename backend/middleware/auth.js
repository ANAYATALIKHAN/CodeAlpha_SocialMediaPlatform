const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const httpError = require('../utils/httpError');

module.exports = async function auth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw httpError(401, 'Please log in');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw httpError(401, 'Session expired, please log in again');
  }
  req.user = await User.findById(payload.sub);
  if (!req.user) throw httpError(401, 'Account no longer exists');
  next();
};

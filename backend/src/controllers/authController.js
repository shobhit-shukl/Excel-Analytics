const User = require('../models/User');
const generateToken = require('../utils/generateToken');

/** POST /api/auth/register */
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email is already registered' });
    }

    // First registered account becomes admin for easy bootstrapping
    const userCount = await User.estimatedDocumentCount();
    const user = await User.create({
      name,
      email,
      password,
      role: userCount === 0 ? 'admin' : 'user',
    });

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/** POST /api/auth/login */
async function login(req, res, next) {
  try {
    const { email, password, remember } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    res.json({
      success: true,
      token: generateToken(user._id, Boolean(remember)),
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/auth/me */
async function getMe(req, res) {
  res.json({ success: true, user: req.user.toSafeJSON() });
}

module.exports = { register, login, getMe };

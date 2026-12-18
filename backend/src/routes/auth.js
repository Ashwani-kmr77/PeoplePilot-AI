const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { jwtSecret } = require('../config/env');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

function tokenFor(user) { return jwt.sign({ sub: user._id, role: user.role }, jwtSecret, { expiresIn: '12h' }); }
function publicUser(user) { return { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department }; }

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'Name, email, and a password of 8 to 128 characters are required.' });
    }
    const normalized = email.toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (await User.exists({ email: normalized })) return res.status(409).json({ message: 'An account with this email already exists.' });
    // Self-registration always creates an employee; HR/admin roles are assigned by an administrator.
    const user = await User.create({ name, email: normalized, passwordHash: await bcrypt.hash(password, 12), role: 'employee' });
    res.status(201).json({ token: tokenFor(user), user: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
    if (!user || !user.active || !(await bcrypt.compare(password || '', user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' });
    res.json({ token: tokenFor(user), user: publicUser(user) });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));
module.exports = router;

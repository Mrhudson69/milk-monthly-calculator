const express = require('express');
const router = express.Router();
const admin = require('../config/firebase-admin');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// POST /api/auth/verify-token
// Check if Firebase user exists in our DB
router.post('/verify-token', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'idToken required' });

    const decoded = await admin.auth().verifyIdToken(idToken);
    const user = await User.findOne({ firebaseUid: decoded.uid });

    if (user) {
      return res.json({ exists: true, user: { name: user.name, phone: user.phone, lang: user.lang } });
    } else {
      return res.json({ exists: false, phone: decoded.phone_number || '' });
    }
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
});

// POST /api/auth/register
// Create new user after first OTP verification
router.post('/register', async (req, res) => {
  let decoded = null;
  try {
    const { idToken, name } = req.body;
    if (!idToken || !name) return res.status(400).json({ error: 'idToken and name required' });

    decoded = await admin.auth().verifyIdToken(idToken);
    const phone = decoded.phone_number || '';

    // Check if already registered
    const existing = await User.findOne({ firebaseUid: decoded.uid });
    if (existing) {
      return res.json({ user: { name: existing.name, phone: existing.phone, lang: existing.lang } });
    }

    const user = await User.create({
      firebaseUid: decoded.uid,
      phone,
      name: name.trim(),
    });

    return res.status(201).json({ user: { name: user.name, phone: user.phone, lang: user.lang } });
  } catch (err) {
    console.error('Registration error:', err);
    if (err.code === 11000 && decoded) {
      // Already registered — return existing user
      const existing = await User.findOne({ firebaseUid: decoded.uid });
      if (existing) {
        return res.json({ user: { name: existing.name, phone: existing.phone, lang: existing.lang } });
      }
    }
    return res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const { name, phone, lang } = req.user;
  res.json({ name, phone, lang });
});

// PUT /api/auth/lang
router.put('/lang', authMiddleware, async (req, res) => {
  const { lang } = req.body;
  if (!['hi', 'en'].includes(lang)) return res.status(400).json({ error: 'Invalid language' });
  req.user.lang = lang;
  await req.user.save();
  res.json({ lang });
});

module.exports = router;

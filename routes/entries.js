const express = require('express');
const router = express.Router();
const MilkEntry = require('../models/MilkEntry');
const authMiddleware = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// POST /api/entries — Add a milk entry
router.post('/', async (req, res) => {
  try {
    const { date, session, quantity, rate } = req.body;

    if (!date || !session || !quantity || !rate) {
      return res.status(400).json({ error: 'date, session, quantity, rate are required' });
    }
    if (!['morning', 'evening'].includes(session)) {
      return res.status(400).json({ error: 'session must be morning or evening' });
    }
    if (quantity <= 0 || rate <= 0) {
      return res.status(400).json({ error: 'quantity and rate must be positive' });
    }

    const amount = parseFloat((quantity * rate).toFixed(2));
    const entryDate = new Date(date + 'T00:00:00.000Z');

    const entry = await MilkEntry.create({
      userId: req.user._id,
      date: entryDate,
      session,
      quantity,
      rate,
      amount,
    });

    res.status(201).json(entry);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'Entry already exists for this date and session. Delete it first or use a different session.',
      });
    }
    res.status(500).json({ error: 'Failed to add entry' });
  }
});

// GET /api/entries — Get entries with optional date range
router.get('/', async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = { userId: req.user._id };

    if (from && to) {
      filter.date = {
        $gte: new Date(from + 'T00:00:00.000Z'),
        $lte: new Date(to + 'T23:59:59.999Z'),
      };
    }

    const entries = await MilkEntry.find(filter).sort({ date: 1, session: 1 });
    const grandTotal = entries.reduce((sum, e) => sum + e.amount, 0);
    const totalQuantity = entries.reduce((sum, e) => sum + e.quantity, 0);

    res.json({
      entries,
      grandTotal: parseFloat(grandTotal.toFixed(2)),
      totalQuantity: parseFloat(totalQuantity.toFixed(2)),
      count: entries.length,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch entries' });
  }
});

// GET /api/entries/today — Get today's entries
router.get('/today', async (req, res) => {
  try {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    const filter = {
      userId: req.user._id,
      date: new Date(dateStr + 'T00:00:00.000Z'),
    };

    const entries = await MilkEntry.find(filter).sort({ session: 1 });
    res.json({ entries });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch today entries' });
  }
});

// PUT /api/entries/:id — Update an entry
router.put('/:id', async (req, res) => {
  try {
    const entry = await MilkEntry.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ error: 'Entry not found' });

    const { quantity, rate } = req.body;
    if (quantity !== undefined) entry.quantity = quantity;
    if (rate !== undefined) entry.rate = rate;
    entry.amount = parseFloat((entry.quantity * entry.rate).toFixed(2));

    await entry.save();
    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update entry' });
  }
});

// DELETE /api/entries/:id — Delete an entry
router.delete('/:id', async (req, res) => {
  try {
    const result = await MilkEntry.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!result) return res.status(404).json({ error: 'Entry not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete entry' });
  }
});

module.exports = router;

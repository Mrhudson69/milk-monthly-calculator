const mongoose = require('mongoose');

const milkEntrySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  session: { type: String, enum: ['morning', 'evening'], required: true },
  quantity: { type: Number, required: true, min: 0 },
  rate: { type: Number, required: true, min: 0 },
  amount: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

// One entry per date per session
milkEntrySchema.index({ date: 1, session: 1 }, { unique: true });
// Fast date-range queries
milkEntrySchema.index({ date: 1 });

module.exports = mongoose.model('MilkEntry', milkEntrySchema);

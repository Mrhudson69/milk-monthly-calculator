const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firebaseUid: { type: String, required: true, unique: true, index: true },
  phone: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  lang: { type: String, enum: ['hi', 'en'], default: 'hi' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);

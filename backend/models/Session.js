const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  origin: { type: String, required: true, index: true },
  seconds: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Session', SessionSchema);

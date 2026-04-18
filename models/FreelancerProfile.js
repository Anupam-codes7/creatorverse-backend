const mongoose = require('mongoose');

const freelancerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  skills: [String],
  bio: String,
  portfolioLink: String,
  startingPrice: String,
  contactEmail: String,
  isAvailable: { type: Boolean, default: true }
});

module.exports = mongoose.model('FreelancerProfile', freelancerProfileSchema);
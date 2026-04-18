const mongoose = require('mongoose');

const creatorProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  channelId: String,
  channelName: String,
  channelUrl: String,
  subscriberCount: Number,
  totalViews: Number,
  videoCount: Number,
  niche: String,
  profilePicture: String,
  description: String,
  topVideos: Array,
  lastFetched: Date
});

module.exports = mongoose.model('CreatorProfile', creatorProfileSchema);
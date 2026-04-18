const router = require('express').Router();
const axios = require('axios');
const auth = require('../middleware/auth');
const CreatorProfile = require('../models/CreatorProfile');

const cache = {};
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

const rapidApiHeaders = {
  'x-rapidapi-key': process.env.RAPIDAPI_KEY,
  'x-rapidapi-host': process.env.RAPIDAPI_HOST,
};

// Connect channel
router.post('/connect', auth, async (req, res) => {
  try {
    const { channelUrl, manual, channelName, subscriberCount, totalViews, videoCount, niche } = req.body;

    if (manual) {
      const profile = await CreatorProfile.findOneAndUpdate(
        { userId: req.user.id },
        {
          userId: req.user.id,
          channelName,
          channelUrl,
          subscriberCount,
          totalViews,
          videoCount,
          niche,
          topVideos: [],
          lastFetched: new Date()
        },
        { upsert: true, new: true }
      );
      return res.json(profile);
    }

    let channelId = channelUrl.trim();
    let handle = '';

    if (channelUrl.includes('youtube.com/@')) {
      handle = channelUrl.split('@')[1].split('/')[0];
    } else if (channelUrl.includes('youtube.com/channel/')) {
      channelId = channelUrl.split('channel/')[1].split('/')[0];
    }

    let channelData;

    if (handle) {
      const searchRes = await axios.get(`https://${process.env.RAPIDAPI_HOST}/search`, {
        params: { part: 'snippet', q: handle, type: 'channel', maxResults: 1 },
        headers: rapidApiHeaders
      });

      const channelId2 = searchRes.data.items?.[0]?.id?.channelId;
      console.log('Found channelId:', channelId2);

      if (!channelId2) return res.status(404).json({ message: 'Channel not found' });

      const channelRes = await axios.get(`https://${process.env.RAPIDAPI_HOST}/channels`, {
        params: { part: 'snippet,statistics', id: channelId2 },
        headers: rapidApiHeaders
      });
      channelData = channelRes.data.items?.[0];
    } else {
      const res1 = await axios.get(`https://${process.env.RAPIDAPI_HOST}/channels`, {
        params: { part: 'snippet,statistics', id: channelId },
        headers: rapidApiHeaders
      });
      channelData = res1.data.items?.[0];
    }

    if (!channelData) return res.status(404).json({ message: 'Channel not found' });

    const { snippet, statistics } = channelData;

    const vidRes = await axios.get(`https://${process.env.RAPIDAPI_HOST}/search`, {
      params: { part: 'snippet', channelId: channelData.id, order: 'viewCount', maxResults: 5, type: 'video' },
      headers: rapidApiHeaders
    });

    const profile = await CreatorProfile.findOneAndUpdate(
      { userId: req.user.id },
      {
        userId: req.user.id,
        channelId: channelData.id,
        channelName: snippet.title,
        channelUrl,
        subscriberCount: parseInt(statistics.subscriberCount),
        totalViews: parseInt(statistics.viewCount),
        videoCount: parseInt(statistics.videoCount),
        profilePicture: snippet.thumbnails?.default?.url,
        description: snippet.description,
        topVideos: vidRes.data.items || [],
        lastFetched: new Date()
      },
      { upsert: true, new: true }
    );

    res.json(profile);
  } catch (err) {
    console.error('YouTube connect error:', err.response?.data || err.message);
    res.status(500).json({ message: err.response?.data?.message || err.message });
  }
});

// Get stored stats
router.get('/stats', auth, async (req, res) => {
  try {
    const profile = await CreatorProfile.findOne({ userId: req.user.id });
    if (!profile) return res.status(404).json({ message: 'No channel connected yet' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Trending by niche — with caching
router.get('/trending', auth, async (req, res) => {
  try {
    const { niche } = req.query;
    const nicheQuery = niche || 'Tech';

    // Return cached data if available
    if (cache[nicheQuery] && Date.now() - cache[nicheQuery].time < CACHE_DURATION) {
      console.log('Returning cached trending for:', nicheQuery);
      return res.json(cache[nicheQuery].data);
    }

    const response = await axios.get(`https://${process.env.RAPIDAPI_HOST}/search`, {
      params: {
        part: 'snippet',
        q: `${nicheQuery} trending`,
        order: 'viewCount',
        maxResults: 5,
        type: 'video',
        regionCode: 'IN'
      },
      headers: rapidApiHeaders
    });

    const data = response.data.items || [];

    // Save to cache
    cache[nicheQuery] = { data, time: Date.now() };
    console.log('Cached trending for:', nicheQuery);

    res.json(data);
  } catch (err) {
    console.error('Trending error:', err.response?.data || err.message);
    res.status(500).json({ message: err.response?.data?.message || err.message });
  }
});

module.exports = router;
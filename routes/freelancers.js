const router = require('express').Router();
const auth = require('../middleware/auth');
const FreelancerProfile = require('../models/FreelancerProfile');
const User = require('../models/User');

// Get all freelancers (with optional skill filter)
router.get('/', async (req, res) => {
  try {
    const { skill } = req.query;
    const filter = skill ? { skills: { $in: [skill] } } : {};
    const profiles = await FreelancerProfile.find(filter).populate('userId', 'name avatar');
    res.json(profiles);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single freelancer
router.get('/:id', async (req, res) => {
  try {
    const profile = await FreelancerProfile.findById(req.params.id).populate('userId', 'name avatar');
    if (!profile) return res.status(404).json({ message: 'Not found' });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update own freelancer profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { skills, bio, portfolioLink, startingPrice, contactEmail, isAvailable } = req.body;
    const profile = await FreelancerProfile.findOneAndUpdate(
      { userId: req.user.id },
      { skills, bio, portfolioLink, startingPrice, contactEmail, isAvailable },
      { upsert: true, new: true }
    );
    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
const router = require('express').Router();
const axios = require('axios');
const auth = require('../middleware/auth');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

async function callAI(prompt) {
  const response = await axios.post(
    GROQ_URL,
    {
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  const raw = response.data.choices[0].message.content;
  const clean = raw.replace(/```json|```/g, '').trim();
  return JSON.parse(clean);
}

router.post('/generate', auth, async (req, res) => {
  try {
    const { topic } = req.body;
    console.log('Generating for topic:', topic);

    const prompt = `You are a YouTube SEO expert. Given this video topic: "${topic}"
    Return a JSON object with exactly these keys:
    - titles: array of 5 catchy YouTube title strings
    - description: one full SEO YouTube description (150 words)
    - hashtags: array of 15 hashtag strings (with # symbol)
    - thumbnailTip: one string with thumbnail text suggestion
    Return only valid JSON, no extra text, no markdown.`;

    const result = await callAI(prompt);
    res.json(result);
  } catch (err) {
    console.error('AI generate error:', err.response?.data || err.message);
    res.status(500).json({ message: err.response?.data?.error?.message || err.message });
  }
});

router.post('/coach', auth, async (req, res) => {
  try {
    const { videos, channelName, niche } = req.body;
    console.log('Coach request for:', channelName, niche);

    const prompt = `You are a YouTube growth coach. Analyze this creator's data:
    Channel: ${channelName}, Niche: ${niche}
    Last videos: ${JSON.stringify(videos)}
    
    Return a JSON object with:
    - tips: array of 3 objects, each with { title: string, body: string, icon: emoji }
    - postingFrequency: string recommendation
    - bestTimeToPost: string
    Return only valid JSON, no extra text, no markdown.`;

    const result = await callAI(prompt);
    res.json(result);
  } catch (err) {
    console.error('AI coach error:', err.response?.data || err.message);
    res.status(500).json({ message: err.response?.data?.error?.message || err.message });
  }
});

module.exports = router;
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

console.log('FULL URI:', process.env.MONGO_URI);

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'CreatorVerse API running ✅' }));

app.post('/api/test', (req, res) => {
  res.json({ message: 'Server works!', host: mongoose.connection.host });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected ✅');
    console.log('Connected to host:', mongoose.connection.host);

    app.use('/api/auth', require('./routes/auth'));
    app.use('/api/youtube', require('./routes/youtube'));
    app.use('/api/ai', require('./routes/ai'));
    app.use('/api/freelancers', require('./routes/freelancers'));
    app.use('/api/profile', require('./routes/profile'));

    app.listen(process.env.PORT, () => console.log(`Server running on port ${process.env.PORT} ✅`));
  })
  .catch(err => console.error('MongoDB error:', err.message));
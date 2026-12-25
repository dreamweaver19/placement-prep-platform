const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
if (process.env.NODE_ENV !== 'production') app.use(cors());
app.use(express.json());

app.use('/api/leetcode', require('./routes/leetcode'));
app.use('/api/study', require('./routes/study'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dsa', require('./routes/dsa'));
app.use('/api/questions', require('./routes/questions')); 
app.use('/api/interview', require('./routes/interview'));
app.use('/api/resume', require('./routes/resume'));


app.get('/healthz', (req, res) => res.sendStatus(200));
if (process.env.NODE_ENV === 'production') {
  const path = require('node:path');
  const dist = path.join(__dirname, '../client/dist');
  app.use('/api', (req, res) => res.status(404).json({ message: 'Unknown API route' }));
  app.use(express.static(dist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  connectDB()
    .then(async () => {
      if (!await require('./models/Question').exists({})) await require('./seed')();
      app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}

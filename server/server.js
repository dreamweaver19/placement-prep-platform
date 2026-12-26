const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();

const app = express();
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
if (process.env.NODE_ENV !== 'production') app.use(cors());
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
    'Content-Security-Policy': "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self' blob:",
  });
  next();
});
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '256kb' }));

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
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large') return res.status(413).json({ msg: 'Request too large.' });
  if (err.status === 400) return res.status(400).json({ msg: 'Invalid request.' });
  console.error('Unhandled request error', req.method, err.name);
  res.status(500).json({ msg: 'Server error' });
});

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

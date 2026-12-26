// Browser tests and benchmarks must never use application credentials or Atlas.
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
module.exports = async function fixture(port = 0) {
  const db = 'prep_fixture_' + randomUUID().replaceAll('-', '');
  process.env.JWT_SECRET = randomUUID();
  process.env.NODE_ENV = 'production';
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/' + db;
  const gemini = require('../utils/gemini');
  gemini.generateContent = async () => JSON.stringify({ days: Array.from({length:7}, (_, i) =>
    ({title:'Practice ' + (i+1), task:'Review one example.'})) });
  const app = require('../server');
  await mongoose.connect(process.env.MONGO_URI, {serverSelectionTimeoutMS:5000});
  await require('../seed')();
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  const server = await new Promise((resolve, reject) => {
    const s = app.listen(port, '127.0.0.1', () => resolve(s)).on('error', reject);
  });
  return { url:'http://127.0.0.1:' + server.address().port, async close() {
    await new Promise(resolve => server.close(resolve));
    if (mongoose.connection.name === db) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }};
};

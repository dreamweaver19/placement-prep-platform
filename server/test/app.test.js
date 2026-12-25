const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');

// Always run against a unique local database. Do not read production credentials.
const db = 'prep_test_' + randomUUID().replaceAll('-', '');
process.env.JWT_SECRET = randomUUID();
process.env.NODE_ENV = 'test';
const ai = require('../utils/gemini');
ai.generateContent = async (_, options) => options?.json === false
  ? 'Practice with examples.' : JSON.stringify({ atsScore: 0, feedback: 'Include relevant projects.' });
const app = require('../server');
const seed = require('../seed');
let server, url, token;
const user = { email: 'Test@example.invalid', name: 'Candidate', password: randomUUID() };

async function request(method, path, body, expected = 200) {
  const response = await fetch(url + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  assert.equal(response.status, expected, method + ' ' + path + ' returned ' + response.status);
  return result;
}

before(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/' + db, { serverSelectionTimeoutMS: 4000 });
  await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
  url = 'http://127.0.0.1:' + server.address().port + '/api';
  token = (await request('POST', '/auth/register', user, 201)).token;
});

after(async () => {
  server?.close();
  if (mongoose.connection.name === db && mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

test('sign-in, duplicate registration, profile edits and missing session', async () => {
  token = null;
  await request('GET', '/auth/profile', undefined, 401);
  await request('POST', '/auth/register', { ...user, email: user.email.toLowerCase() }, 400);
  await request('POST', '/auth/login', { ...user, password: 'incorrect' }, 400);
  token = (await request('POST', '/auth/login', user)).token;
  await request('PUT', '/auth/profile', { name: 'Updated', targetCompanies: ['Sample'] });
  const profile = await request('GET', '/auth/profile');
  assert.equal(profile.name, 'Updated');
  assert.deepEqual(profile.targetCompanies, ['Sample']);
  assert.equal(profile.password, undefined);
});

test('practice CRUD, combined filters, validation and dashboard totals', async () => {
  const item = { title: 'Two Sum', topic: 'Array', difficulty: 'Easy', status: 'Todo' };
  const path = '/dsa/' + (await request('POST', '/dsa', item))._id;
  await request('PUT', path, { status: 'Solved', notes: 'Use a map' });
  await request('PUT', path, { status: 'unknown' }, 400);
  assert.equal((await request('GET', '/dsa?status=Todo')).length, 0);
  assert.equal((await request('GET', '/dsa?status=Solved&difficulty=Easy&topic=Array'))[0].notes, 'Use a map');
  const stats = await request('GET', '/dsa/stats');
  assert.deepEqual(stats.byTopic.Array, { total: 1, solved: 1 });
  await request('DELETE', path);
  assert.equal((await request('GET', '/dsa/stats')).total, 0);
});

test('starter questions, contributions, company filters and one vote per account', async () => {
  await seed();
  const count = (await request('GET', '/questions')).length;
  assert.ok(count > 0);
  const entry = await request('POST', '/questions', { company: 'Example', question: 'What is a queue?', category: 'Technical', answer: 'FIFO' });
  await seed();
  assert.equal((await request('GET', '/questions')).length, count + 1);
  assert.ok((await request('GET', '/questions/companies')).includes('Example'));
  const path = '/questions/' + entry._id + '/upvote';
  await Promise.all([request('PUT', path), request('PUT', path)]);
  const [q] = await request('GET', '/questions?company=Example&role=SDE&difficulty=Medium&category=Technical');
  assert.equal(q.upvotes, 1);
  assert.equal(q.voted, true);
  assert.ok(q.contributedBy.name);
  assert.equal(q.voters, undefined);
});

test('résumé score of zero, history and deletion', async () => {
  const scan = await request('POST', '/resume/analyze', { role: 'SDE', resumeText: 'Example' });
  assert.equal(scan.atsScore, 0);
  assert.equal((await request('GET', '/resume/history')).length, 1);
  await request('DELETE', '/resume/history/' + scan._id);
  assert.equal((await request('GET', '/resume/history')).length, 0);
});

test('interview history, average and answer details', async () => {
  const result = await request('POST', '/interview/save', { questions: [{ score: 5 }, { score: 9 }] });
  assert.equal(result.overallScore, 7);
  assert.equal((await request('GET', '/interview/sessions')).length, 1);
  assert.equal((await request('GET', '/interview/sessions/' + result._id)).questions.length, 2);
});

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
  if (expected === 429) {
    assert.equal(Number(response.headers.get('retry-after')), result.retryAfter);
    assert.match(response.headers.get('ratelimit'), /remaining=0/);
  }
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

test('demo visitors have separate data, expiring records and read-only public access', async () => {
  const member = token;
  try {
    const first = await request('POST', '/auth/demo', {}, 201);
    token = first.token;
    assert.equal(first.user.demo, true);
    assert.equal(first.user.password, undefined);
    assert.equal((await request('GET', '/auth/profile')).demo, true);
    const problem = await request('POST', '/dsa', { title: 'Private', topic: 'Graph', difficulty: 'Hard' });
    assert.ok(problem.expiresAt);
    const scan = await request('POST', '/resume/analyze', { resumeText: 'Synthetic PDF', role: 'SDE' });
    assert.equal(scan.expiresAt, first.user.expiresAt);
    const saved = await request('POST', '/interview/save', { questions: [{ score: 9 }] });
    assert.equal(saved.expiresAt, first.user.expiresAt);
    const questions = await request('GET', '/questions');
    await request('PUT', '/questions/' + questions[0]._id + '/upvote', {}, 403);
    await request('POST', '/questions', {}, 403);
    const sessions = await request('GET', '/interview/sessions');
    assert.equal(sessions.length, 4);
    assert.equal((await request('GET', '/interview/sessions/' + sessions[0]._id)).overallScore, 9);
    assert.equal((await request('GET', '/resume/history')).length, 2);
    const second = await request('POST', '/auth/demo', {}, 201);
    token = second.token;
    assert.notEqual(first.user.id, second.user.id);
    assert.equal((await request('GET', '/resume/history')).length, 1);
    assert.equal((await request('GET', '/interview/sessions')).length, 3);
    assert.equal((await request('GET', '/dsa/stats')).total, 5);
    assert.equal((await request('GET', '/dsa')).some(item => item.title === 'Private'), false);
    for (const model of ['User', 'InterviewSession', 'ResumeAnalysis', 'Problem']) {
      const collection = mongoose.model(model);
      const docs = await collection.find(model === 'User' ? { _id: first.user.id } : { user: first.user.id });
      assert.ok(docs.length && docs.every(row => row.expiresAt.getTime() === Date.parse(first.user.expiresAt)));
      await collection.init();
      assert.ok((await collection.listIndexes()).some(i => i.key.expiresAt && i.expireAfterSeconds === 0));
    }
  } finally { token = member; }
});

test('AI endpoints share a limit while history remains accessible', async () => {
  const member = token;
  try {
    token = (await request('POST', '/auth/demo', {}, 201)).token;
    for (let i = 0; i < 12; i++) {
      await request('POST', '/interview/evaluate', { question: 'Test', answer: 'Example', role: 'SDE' });
    }
    const denied = await request('POST', '/resume/analyze', { role: 'Dev', resumeText: 'Example' }, 429);
    assert.ok(denied.retryAfter > 0);
    await request('POST', '/interview/generate', {}, 429);
    await request('POST', '/interview/save', {}, 429);
    await request('POST', '/study/generate', {}, 429);
    assert.equal((await request('GET', '/resume/history')).length, 1);
  } finally { token = member; }
});

test('LeetCode sync caches public counts, preserves them on failure and disconnects', async t => {
  const source = require('../utils/leetcode');
  const profile = { username: 'fixture', counts: { All: 24, Easy: 10, Medium: 12, Hard: 2 }, recent: [], syncedAt: new Date() };
  const lookup = t.mock.method(source, 'readProfile', async name => {
    if (name === 'missing') return null;
    if (name === 'offline') throw new Error('offline');
    return profile;
  });
  await request('POST', '/leetcode', { username: 'bad name' }, 400);
  await request('POST', '/leetcode', { username: 'fixture' });
  await request('POST', '/leetcode', { username: 'fixture' });
  assert.equal(lookup.mock.callCount(), 1);
  await request('POST', '/leetcode', { username: 'missing' }, 404);
  await request('POST', '/leetcode', { username: 'offline' }, 503);
  assert.deepEqual((await request('GET', '/leetcode')).counts, profile.counts);
  await request('DELETE', '/leetcode');
  assert.equal(await request('GET', '/leetcode'), null);
});

test('eight tracks link to practice questions and store progress independently', async () => {
  const { tracks } = await request('GET', '/study');
  assert.equal(Object.keys(tracks).length, 8);
  for (const [company, tasks] of Object.entries(tracks)) {
    assert.equal(tasks.length, 4);
    assert.ok((await request('GET', '/questions?company=' + company)).length);
  }
  const item = { company: 'Amazon', index: 1, done: true };
  await request('PUT', '/study/progress', item);
  await request('PUT', '/study/progress', item);
  assert.deepEqual((await request('GET', '/study')).practiceDone, ['Amazon-1']);
  await request('PUT', '/study/progress', { ...item, done: false });
  assert.deepEqual((await request('GET', '/study')).practiceDone, []);
});

test('personalized roadmaps use progress and survive failed regeneration', async t => {
  const previous = token;
  try {
    token = (await request('POST', '/auth/demo', {}, 201)).token;
    t.mock.method(require('../utils/leetcode'), 'readProfile', async () => ({
      username: 'exampleUser', counts: { All: 31 }, syncedAt: new Date(), recent: [],
    }));
    await request('POST', '/leetcode', { username: 'exampleUser' });
    const model = t.mock.method(ai, 'generateContent', async prompt => {
      assert.match(prompt, /Graph/);
      assert.match(prompt, /Docker/);
      assert.match(prompt, /31/);
      assert.match(prompt, /8,7,5/);
      assert.doesNotMatch(prompt, /exampleUser|Alex Patel/);
      return JSON.stringify({ days: Array.from({ length: 7 }, (_, i) => ({ title: 'Review ' + i, task: 'Solve two graph problems.' })) });
    });
    const input = { company: 'Amazon', role: 'SDE', minutes: 60 };
    const plan = await request('POST', '/study/generate', input);
    assert.equal(plan.days.length, 7);
    const day = { company: 'Amazon', planId: plan.id, index: 0, done: true };
    await request('PUT', '/study/progress', day);
    await request('PUT', '/study/progress', { ...day, planId: 'outdated' }, 409);
    model.mock.mockImplementation(async () => '{"days":[]}');
    await request('POST', '/study/generate', input, 503);
    const saved = await request('GET', '/study');
    assert.equal(saved.plans.Amazon.days[0].done, true);
    token = previous;
    assert.deepEqual((await request('GET', '/study')).plans, {});
    assert.equal(await request('GET', '/leetcode'), null);
  } finally { token = previous; }
});

test('private API responses use browser protections and disable caching', async () => {
  const response = await fetch(url+'/auth/profile', {headers:{Authorization:'Bearer '+token}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.equal(response.headers.get('x-frame-options'),'DENY');
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(response.headers.get('x-powered-by'),null);
  const bad = await fetch(url+'/auth/login', {method:'POST',headers:{'Content-Type':'application/json'},body:'{'});
  assert.equal(bad.status,400);
  assert.deepEqual(await bad.json(),{msg:'Invalid request.'});
});

test('activity totals exclude demos, test accounts, old records and personal data', async () => {
  const User = require('../models/User');
  const Problem = require('../models/Problem');
  const usage = require('../scripts/usage');
  const owners = await User.create([
    {name:'A',email:'a@example.org',password:'!'},
    {name:'B',email:'b@example.org',password:'!'},
    {name:'C',email:'c@example.org',password:'!',expiresAt:new Date(Date.now()+60000)},
  ]);
  const row = { title:'Practice',topic:'Array',difficulty:'Easy' };
  await Problem.create(owners.map((owner,i)=>({...row,user:owner._id,createdAt:i===1?new Date(0):new Date()})));
  await Problem.create({...row,user:owners[0]._id});
  const {since,through,...counts} = await usage();
  assert.equal(through-since,30*86400000);
  assert.deepEqual(counts,{accounts:2,activeAccounts:1,problems:2,scans:0,interviews:0});
});

test('an incomplete review never adds a made-up score to history', async t => {
  const generate = t.mock.method(ai, 'generateContent');
  const input = { role: 'SDE', resumeText: 'Sample' };
  const before = await request('GET', '/resume/history');
  for (const atsScore of [undefined, -1, 101, '80']) {
    generate.mock.mockImplementation(async () => JSON.stringify({ atsScore }));
    await request('POST', '/resume/analyze', input, 502);
  }
  assert.deepEqual(await request('GET', '/resume/history'), before);
});

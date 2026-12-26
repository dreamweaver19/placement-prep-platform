const assert = require('node:assert/strict');
const fixture = require('./fixture');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

async function benchmark() {
  const app = await fixture();
  try {
    const Problem = require('../models/Problem');
    const users = Array.from({ length: 100 }, () => new mongoose.Types.ObjectId());
    await Problem.insertMany(users.flatMap(user => Array.from({length:100}, (_,i) => ({
      user, title:'Practice '+i, topic:'Topic '+i%8, difficulty:'Easy', status:i%2?'Solved':'Todo'
    }))));
    const headers = users.map(id => ({Authorization:'Bearer '+jwt.sign({user:{id}}, process.env.JWT_SECRET,{expiresIn:'5m'})}));
    async function read(i) {
      const start = performance.now();
      const r = await fetch(app.url+'/api/dsa/stats', {headers:headers[i%users.length]});
      assert.equal(r.status, 200);
      const data = await r.json();
      assert.equal(data.total,100);
      assert.equal(data.solved,50);
      return performance.now()-start;
    }
    for(let i=0;i<10;i++) await read(i);
    for(const concurrency of [1,8]) {
      const start = performance.now();
      const samples = [];
      await Promise.all(Array.from({length:concurrency}, async (_,worker) => {
        for(let i=worker;i<200;i+=concurrency) samples.push(await read(i));
      }));
      const elapsed = performance.now()-start;
      samples.sort((a,b)=>a-b);
      console.log({ concurrency, requests:samples.length, p50ms:+samples[99].toFixed(2),
        p95ms:+samples[189].toFixed(2), requestsPerSecond:Math.round(samples.length*1000/elapsed) });
    }
  } finally { await app.close(); }
}
benchmark().catch(err => {console.error(err);process.exit(1);});

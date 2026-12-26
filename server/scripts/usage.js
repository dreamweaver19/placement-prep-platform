// Aggregate only. No raw accounts, resume text, IPs or interview answers leave MongoDB.
const mongoose = require('mongoose');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Scan = require('../models/ResumeAnalysis');
const Interview = require('../models/InterviewSession');

async function usage(now = new Date()) {
  const since = new Date(now.getTime() - 30 * 86400000);
  const events = [[Problem,'createdAt'], [Scan,'createdAt'], [Interview,'completedAt']];
  const [result] = await User.aggregate([
    { $match: { expiresAt: null, email: { $not: /\.invalid$/i } } },
    { $project: { createdAt: 1 } },
    ...events.map(([model, date], i) => ({ $lookup: {
      from: model.collection.name, localField: '_id', foreignField: 'user',
      pipeline: [{ $match: { [date]: { $gte: since, $lte: now } } }, { $count: 'n' }],
      as: 'events' + i,
    } })),
    { $project: { createdAt: 1, counts: events.map((_, i) =>
      ({ $ifNull: [{ $first: '$events'+i+'.n' }, 0] })) } },
    { $group: {
      _id: null, accounts: { $sum: 1 },
      activeAccounts: { $sum: { $cond: [{ $gt: [{ $sum: '$counts' }, 0] }, 1, 0] } },
      ...Object.fromEntries(['problems','scans','interviews'].map((key,i) =>
        [key, { $sum: { $arrayElemAt: ['$counts',i] } }])),
    } },
    { $project: { _id: 0 } },
  ]).option({ maxTimeMS: 15000 });
  return { since, through: now, ...(result || { accounts:0, activeAccounts:0, problems:0, scans:0, interviews:0 }) };
}
module.exports = usage;

if (require.main === module) {
  require('dotenv').config({ quiet:true });
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('Set MONGO_URI to a read-only database connection.');
  mongoose.connect(uri, { autoIndex:false, autoCreate:false })
    .then(() => usage()).then(report => console.log(JSON.stringify(report)))
    .catch(() => { console.error('Could not read usage totals. Check the database connection.'); process.exitCode = 1; })
    .finally(() => mongoose.disconnect());
}

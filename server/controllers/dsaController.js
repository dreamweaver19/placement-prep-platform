const Problem = require('../models/Problem');

// Get all problems for logged in user
exports.getProblems = async (req, res) => {
  try {
    const { status, difficulty, topic } = req.query;
    const filter = { user: req.user.id };
    if (status) filter.status = status;
    if (difficulty) filter.difficulty = difficulty;
    if (topic) filter.topic = topic;

    const problems = await Problem.find(filter).sort({ createdAt: -1 }).lean();
    res.json(problems);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ msg: 'Check the problem details and use an HTTP or HTTPS link.' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};

// Add a problem
exports.addProblem = async (req, res) => {
  try {
    const { title, link, difficulty, topic, status, notes } = req.body;
    const problem = new Problem({
      user: req.user.id,
      expiresAt: req.user.expiresAt,
      title, link, difficulty, topic, status, notes
    });
    await problem.save();
    res.json(problem);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ msg: 'Check the problem details and use an HTTP or HTTPS link.' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};

// Update a problem
exports.updateProblem = async (req, res) => {
  try {
    const problem = await Problem.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: Object.fromEntries(['title', 'link', 'difficulty', 'topic', 'status', 'notes']
        .filter(key => Object.hasOwn(req.body, key)).map(key => [key, req.body[key]])) },
      { returnDocument: 'after', runValidators: true }
    );
    if (!problem) return res.status(404).json({ msg: 'Problem not found' });
    res.json(problem);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ msg: 'Check the problem details and use an HTTP or HTTPS link.' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};

// Delete a problem
exports.deleteProblem = async (req, res) => {
  try {
    const problem = await Problem.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });
    if (!problem) return res.status(404).json({ msg: 'Problem not found' });
    res.json({ msg: 'Deleted' });
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ msg: 'Check the problem details and use an HTTP or HTTPS link.' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};

// Get stats (for dashboard)
exports.getStats = async (req, res) => {
  try {
    const problems = await Problem.find({ user: req.user.id }).select('topic status -_id').lean();
    const total = problems.length;
    const solved = problems.filter(p => p.status === 'Solved').length;
    const attempted = problems.filter(p => p.status === 'Attempted').length;
    const todo = problems.filter(p => p.status === 'Todo').length;

    // Group by topic
    const byTopic = Object.create(null);
    problems.forEach(p => {
      if (!byTopic[p.topic]) byTopic[p.topic] = { total: 0, solved: 0 };
      byTopic[p.topic].total++;
      if (p.status === 'Solved') byTopic[p.topic].solved++;
    });

    res.json({ total, solved, attempted, todo, byTopic });
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ msg: 'Check the problem details and use an HTTP or HTTPS link.' });
    }
    res.status(500).json({ msg: 'Server error' });
  }
};
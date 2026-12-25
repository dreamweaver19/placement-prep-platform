const Question = require('../models/Question');

function present(document, userId) {
  const { voters = [], ...question } = document.toObject();
  return { ...question, voted: voters.some(id => String(id) === userId) };
}

exports.getQuestions = async (req, res) => {
  try {
    const { company, category, role, difficulty } = req.query;
    const filter = {};
    if (company) filter.company = company;
    if (category) filter.category = category;
    if (role) filter.role = role;
    if (difficulty) filter.difficulty = difficulty;

    const questions = await Question.find(filter)
      .populate('contributedBy', 'name')
      .sort({ upvotes: -1, createdAt: -1 });
    res.json(questions.map(q => present(q, req.user.id)));
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ msg: 'Check the question details.' });
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.addQuestion = async (req, res) => {
  try {
    const { company, role, category, question, answer, difficulty } = req.body;
    const q = new Question({
      company, role, category, question, answer, difficulty,
      contributedBy: req.user.id
    });
    await q.save();
    await q.populate('contributedBy', 'name');
    res.json(present(q, req.user.id));
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ msg: 'Check the question details.' });
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.upvoteQuestion = async (req, res) => {
  try {
    const q = await Question.findOneAndUpdate(
      { _id: req.params.id, voters: { $ne: req.user.id } },
      { $inc: { upvotes: 1 }, $addToSet: { voters: req.user.id } },
      { returnDocument: 'after' }
    ) || await Question.findById(req.params.id);
    if (!q) return res.status(404).json({ msg: 'Not found' });
    await q.populate('contributedBy', 'name');
    res.json(present(q, req.user.id));
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ msg: 'Check the question details.' });
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.getCompanies = async (req, res) => {
  try {
    const companies = await Question.distinct('company');
    res.json(companies.sort());
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ msg: 'Check the question details.' });
    res.status(500).json({ msg: 'Server error' });
  }
};
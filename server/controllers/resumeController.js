const gemini = require('../utils/gemini');
const ResumeAnalysis = require('../models/ResumeAnalysis');

exports.analyzeResume = async (req, res) => {
  const { resumeText, role, company, jobDescription } = req.body;

  if (typeof resumeText !== 'string' || !resumeText.trim() || typeof role !== 'string' || !role.trim()) {
    return res.status(400).json({ msg: 'Please provide resume text and target role' });
  }

  try {
    const prompt = `
      You are an expert technical recruiter and ATS (Applicant Tracking System) optimizer.
      Analyze the candidate's resume text below against the target role: "${role}" ${company ? `at company: "${company}"` : ''}.
      ${jobDescription ? `Target Job Description:\n${jobDescription}` : ''}

      Resume Text:
      ${resumeText}

      Evaluate the resume and return a JSON object with this exact structure:
      {
        "atsScore": <number between 0 and 100 representing how well the resume matches this target role>,
        "skillsMatched": ["SkillA", "SkillB", ...],
        "skillsMissing": ["SkillC", "SkillD", ...],
        "feedback": "<2-3 sentences of overall styling, format, and content feedback>",
        "bulletPointRewrites": [
          {
            "original": "<an original weak bullet point or project/experience description from the resume>",
            "recommended": "<a concise action and outcome, using only facts and numbers already in the resume>",
            "reason": "<why this recommendation is better>"
          }
        ]
      }

      Return ONLY the valid JSON object, with no markdown code blocks (e.g. do not wrap in \`\`\`json) and no other text.
    `;

    const analysisData = JSON.parse(await gemini.generateContent(prompt));
    const score = analysisData?.atsScore;
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      return res.status(502).json({ msg: 'The review did not return a valid score. Please try again.' });
    }

    const analysis = new ResumeAnalysis({
      user: req.user.id,
      expiresAt: req.user.expiresAt,
      role,
      company: company || '',
      atsScore: score,
      skillsMatched: analysisData.skillsMatched || [],
      skillsMissing: analysisData.skillsMissing || [],
      feedback: analysisData.feedback || 'No feedback provided.',
      bulletPointRewrites: analysisData.bulletPointRewrites || []
    });

    await analysis.save();
    res.json(analysis);
  } catch (err) {
    console.error('Resume request failed', err.name);
    res.status(500).json({ msg: 'Failed to analyze resume' });
  }
};

exports.getAnalyses = async (req, res) => {
  try {
    const analyses = await ResumeAnalysis.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(analyses);
  } catch (err) {
    console.error('Resume request failed', err.name);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.deleteAnalysis = async (req, res) => {
  try {
    const analysis = await ResumeAnalysis.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });
    if (!analysis) return res.status(404).json({ msg: 'Analysis not found' });
    res.json({ msg: 'Analysis deleted' });
  } catch (err) {
    console.error('Resume request failed', err.name);
    res.status(500).json({ msg: 'Server error' });
  }
};

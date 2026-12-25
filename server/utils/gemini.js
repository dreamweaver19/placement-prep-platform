const { setTimeout: delay } = require('node:timers/promises');

const retryable = new Set([408, 429, 500, 502, 503, 504]);
const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

async function generateContent(prompt, { json = true } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Missing GEMINI_API_KEY');

  // Retry generation only. Database writes happen once, in the controller.
  const attempts = [models[0], models[1], models[0]];
  for (const [i, model] of attempts.entries()) {
    let status;
    let retryAfter = 0;
    try {
      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          signal: AbortSignal.timeout(18000),
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: json ? 'application/json' : 'text/plain' },
          }),
        }
      );
      status = response.status;
      if (!response.ok) {
        retryAfter = Number(response.headers.get('retry-after')) * 1000 || 0;
        await response.body?.cancel();
        throw new Error('HTTP ' + status);
      }
      const data = await response.json();
      const candidate = data.candidates?.[0];
      if (data.promptFeedback?.blockReason || candidate?.finishReason === 'SAFETY') {
        throw new Error('Generation blocked');
      }
      const text = candidate?.content?.parts?.filter(p => !p.thought)
        .map(p => p.text || '').join('').trim();
      if (!text) throw new SyntaxError('Empty generation');
      if (json) JSON.parse(text);
      return text;
    } catch (error) {
      const temporary = retryable.has(status) || error.name === 'TimeoutError' ||
        error instanceof TypeError || error instanceof SyntaxError;
      // Never log prompts, responses or credentials.
      const reason = status && status >= 400 ? 'HTTP ' + status : error.name;
      console.warn('Gemini ' + model + ' attempt ' + (i + 1) + ': ' + reason);
      if (!temporary || i === attempts.length - 1 || retryAfter > 5000) {
        throw new Error('Gemini generation failed: ' + reason);
      }
      await delay(Math.max(retryAfter, 500 * 2 ** i + Math.random() * 250));
    }
  }
}

module.exports = { generateContent };

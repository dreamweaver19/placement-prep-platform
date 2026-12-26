const { rateLimit } = require('express-rate-limit');

function limit(count, keyGenerator) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: count,
    keyGenerator,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(req, res) {
      const seconds = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000));
      res.status(429).json({ msg: 'Request limit reached. Try again in ' + Math.ceil(seconds / 60) + ' min.', retryAfter: seconds });
    },
  });
}

// One shared allowance for all AI actions. A demo cannot reset the IP limit.
exports.ai = [limit(12, req => req.user.id), limit(30), limit(100, () => 'service')];
exports.demo = limit(8);
exports.sync = limit(15);
exports.signup = limit(10);
exports.signin = limit(30);

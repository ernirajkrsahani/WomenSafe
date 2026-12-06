// SafeHer Backend Security: Sliding-Window Rate Limiter & Optional API Key / Token Guard

export function createRateLimiter(options = {}) {
  const windowMs = options.windowMs ?? 60_000;
  const maxRequests = options.maxRequests ?? 30;
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const now = Date.now();
    const clientIp =
      req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      'unknown';

    const record = hits.get(clientIp);
    if (!record || now - record.windowStart > windowMs) {
      hits.set(clientIp, { windowStart: now, count: 1 });
      return next();
    }

    if (record.count >= maxRequests) {
      const retryAfterSec = Math.ceil((windowMs - (now - record.windowStart)) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
      return res.status(429).json({
        ok: false,
        error: `Too many requests. Please retry after ${retryAfterSec}s.`,
      });
    }

    record.count += 1;
    return next();
  };
}

export function verifyRelayAccess(env = process.env) {
  return function authGuard(req, res, next) {
    const requiredApiKey = env.RELAY_API_KEY?.trim();
    if (!requiredApiKey) {
      return next();
    }

    const headerKey = req.headers['x-relay-key']?.toString().trim();
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/i, '').trim();

    if (headerKey === requiredApiKey || bearer === requiredApiKey) {
      return next();
    }

    return res.status(401).json({
      ok: false,
      error: 'Unauthorized relay request. Valid API key required.',
    });
  };
}

const buckets = new Map();

const createRateLimiter = ({ windowMs, max, prefix }) => (req, res, next) => {
  const identity = req.user?.userCode || req.user?.userData?.userCode || req.ip || "anonymous";
  const key = `${prefix}:${identity}`;
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || now >= current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (current.count >= max) {
    const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    res.set("Retry-After", retryAfter.toString());
    return res.status(429).json({
      EC: 0,
      EM: `Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ${retryAfter} giây.`,
      DT: null,
    });
  }

  current.count += 1;
  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets.entries()) {
      if (now >= bucket.resetAt) buckets.delete(bucketKey);
    }
  }
  return next();
};

const chatRateLimit = createRateLimiter({ windowMs: 60 * 1000, max: 20, prefix: "chat" });
const supportRateLimit = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 5, prefix: "support" });

module.exports = { createRateLimiter, chatRateLimit, supportRateLimit };

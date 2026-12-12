const createRateLimiter = ({
    windowMs = 15 * 60 * 1000,
    max = 30,
    keyGenerator = (req) => req.ip || req.headers["x-forwarded-for"] || "unknown",
    message = "Too many requests, please try again later."
} = {}) => {
    const store = new Map();

    const pruneExpired = (now) => {
        if (store.size < 2000) return;
        for (const [key, entry] of store.entries()) {
            if (entry.resetAt <= now) {
                store.delete(key);
            }
        }
    };

    return (req, res, next) => {
        const now = Date.now();
        pruneExpired(now);

        const rawKey = keyGenerator(req);
        const key = String(rawKey || "unknown");

        let entry = store.get(key);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            store.set(key, entry);
        }

        entry.count += 1;

        const remaining = Math.max(0, max - entry.count);
        const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

        res.setHeader("RateLimit-Limit", String(max));
        res.setHeader("RateLimit-Remaining", String(remaining));
        res.setHeader("RateLimit-Reset", String(resetSeconds));

        if (entry.count > max) {
            res.setHeader("Retry-After", String(resetSeconds));
            return res.status(429).json({
                success: false,
                message
            });
        }

        return next();
    };
};

export { createRateLimiter };
export default createRateLimiter;

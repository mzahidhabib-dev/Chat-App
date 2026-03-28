const authService = require('../services/auth.service');
const { validationResult } = require("express-validator");

// Basic in-memory login rate limiter (no Redis). Replace with persistent store later.
const loginAttempts = new Map();
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

const getLoginKey = (req) => {
  const email = (req.body?.email || '').toLowerCase().trim();
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
  return `${ip}:${email || 'unknown'}`;
};

const isRateLimited = (key) => {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry) return { limited: false };
  if (now - entry.firstAttemptAt > WINDOW_MS) {
    loginAttempts.delete(key);
    return { limited: false };
  }
  return { limited: entry.count >= MAX_ATTEMPTS, remainingMs: WINDOW_MS - (now - entry.firstAttemptAt) };
};

const recordAttempt = (key) => {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.firstAttemptAt > WINDOW_MS) {
    loginAttempts.set(key, { count: 1, firstAttemptAt: now });
    return;
  }
  entry.count += 1;
  loginAttempts.set(key, entry);
};

const clearAttempts = (key) => loginAttempts.delete(key);

const parseCookies = (cookieHeader = "") => {
  return cookieHeader
    .split(";")
    .map((c) => c.trim())
    .filter(Boolean)
    .reduce((acc, pair) => {
      const idx = pair.indexOf("=");
      if (idx === -1) return acc;
      const key = pair.slice(0, idx);
      const val = pair.slice(idx + 1);
      acc[key] = decodeURIComponent(val);
      return acc;
    }, {});
};

exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0]?.msg || "Validation failed.",
      });
    }

    const result = await authService.register(req.body);

    res.json({
      success: true,
      user: result.user,
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0]?.msg || "Validation failed.",
      });
    }

    const key = getLoginKey(req);
    const rate = isRateLimited(key);
    if (rate.limited) {
      return res.status(429).json({
        success: false,
        message: 'Too many login attempts. Please try again later.',
      });
    }

    const result = await authService.login(req.body);

    res.cookie("token", result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
    });

    clearAttempts(key);

    res.json({
      success: true,
      token: result.token,
      user: result.user,
    });
  } catch (err) {
    const key = getLoginKey(req);
    recordAttempt(key);
    next(err); // 🔥 send to global handler
  }
};

exports.logout = async (req, res) => {
  const cookies = parseCookies(req.headers.cookie || "");
  const token = cookies.token;

  const result = await authService.logout(token);
  if (!result.success) {
    return res.status(500).json({
      success: false,
      message: result.error || "Logout failed",
    });
  }

  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return res.json({ success: true });
};


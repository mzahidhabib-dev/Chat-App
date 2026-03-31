const jwt = require("jsonwebtoken");
const { isTokenBlacklisted } = require("../utils/tokenBlacklist");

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

const apiAuth = async (req, res, next) => {
  const cookies = parseCookies(req.headers.cookie || "");
  const token = cookies.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized.",
    });
  }

  try {
    const blacklisted = await isTokenBlacklisted(token);
    if (blacklisted) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const verifyOptions = {};
    if (process.env.JWT_ISSUER) verifyOptions.issuer = process.env.JWT_ISSUER;
    if (process.env.JWT_AUDIENCE) verifyOptions.audience = process.env.JWT_AUDIENCE;

    const decoded = jwt.verify(token, process.env.JWT_SECRET, verifyOptions);
    req.user = decoded;
    return next();
  } catch (err) {
    if (err?.name === "AbortError" || err?.code === "ECONNREFUSED") {
      return res.status(503).json({
        success: false,
        message: "Auth service unavailable.",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Unauthorized.",
    });
  }
};

module.exports = apiAuth;

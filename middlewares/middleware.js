const jwt = require("jsonwebtoken");
const { blacklistToken, isTokenBlacklisted } = require("../utils/tokenBlacklist");

/**
 * Middleware to authenticate user and validate JWT
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authorization header missing or malformed.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Check if the token is blacklisted (Redis)
    const blacklisted = await isTokenBlacklisted(token);
    if (blacklisted) {
      return res.status(401).json({
        success: false,
        message: "Token is invalid or blacklisted.",
      });
    }

    // Verify the token
    const verifyOptions = {};
    if (process.env.JWT_ISSUER) verifyOptions.issuer = process.env.JWT_ISSUER;
    if (process.env.JWT_AUDIENCE) verifyOptions.audience = process.env.JWT_AUDIENCE;

    const decoded = jwt.verify(token, process.env.JWT_SECRET, verifyOptions);

    // Attach the decoded user payload to the request object
    req.user = decoded;

    next(); // Allow the request to proceed
  } catch (error) {
    if (error?.name === "AbortError" || error?.code === "ECONNREFUSED") {
      return res.status(503).json({
        success: false,
        message: "Auth service unavailable.",
      });
    }
    console.error("JWT Authentication Error:", error.message);

    const errorMessage =
      error.name === 'TokenExpiredError'
        ? 'Token has expired.'
        : 'Invalid or malformed token.';

    return res.status(401).json({
      success: false,
      message: errorMessage,
    });
  }
};

module.exports = { authenticate, blacklistToken };

const bcrypt = require("bcrypt");
const AppError = require("../utils/AppError");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function register({ name, email, password }) {
  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new AppError("Email already exists", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return { success: true, user };
}

async function login({ email, password }) {
  const user = await User.findOne({ where: { email } });

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new AppError("Invalid email or password.", 401);
  }

  const jwtOptions = {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  };
  if (process.env.JWT_ISSUER) jwtOptions.issuer = process.env.JWT_ISSUER;
  if (process.env.JWT_AUDIENCE) jwtOptions.audience = process.env.JWT_AUDIENCE;

  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, jwtOptions);

  return {
    success: true,
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
}

async function logout(token) {
  try {
    if (!token) {
      return { success: true };
    }
    const { blacklistToken } = require("../utils/tokenBlacklist");
    await blacklistToken(token);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || "Logout failed" };
  }
}

module.exports = {
  register,
  login,
  logout,
};

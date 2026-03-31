const jwt = require("jsonwebtoken");
const { getRedisClient } = require("./redisClient");

const getTokenTtlSeconds = (token) => {
  const decoded = jwt.decode(token);
  if (decoded && decoded.exp) {
    const now = Math.floor(Date.now() / 1000);
    return Math.max(decoded.exp - now, 0);
  }
  return 24 * 60 * 60;
};

const blacklistToken = async (token) => {
  if (!token) return;
  const ttl = getTokenTtlSeconds(token);
  if (ttl <= 0) return;
  const client = await getRedisClient();
  await client.set(`bl:${token}`, "1", { EX: ttl });
};

const isTokenBlacklisted = async (token) => {
  if (!token) return false;
  const client = await getRedisClient();
  const val = await client.get(`bl:${token}`);
  return !!val;
};

module.exports = { blacklistToken, isTokenBlacklisted };

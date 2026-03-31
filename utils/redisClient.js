const { createClient } = require("redis");

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

const redisClient = createClient({ url: redisUrl });
let connectPromise = null;

const getRedisClient = async () => {
  if (!connectPromise) {
    connectPromise = redisClient.connect().catch((err) => {
      console.error("Redis connection failed:", err.message || err);
      connectPromise = null;
      throw err;
    });
  }
  if (!redisClient.isOpen) {
    await connectPromise;
  }
  return redisClient;
};

redisClient.on("error", (err) => {
  console.error("Redis error:", err.message || err);
});

module.exports = { getRedisClient, redisClient };

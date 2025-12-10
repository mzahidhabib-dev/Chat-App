// services/user.service.js
const User = require('../models/User');
const BlockedUser = require('../models/BlockedUser');
const logger = require('../utils/logger');

async function getUserById(id) {
  try {
    const user = await User.findOne({ where: { id }, raw: true });
    return { success: true, user };
  } catch (err) {
    logger.error('service:user', 'getUserById failed', err);
    return { success: false, error: err.message || 'DB error' };
  }
}

async function getBlockedUserIds(userId) {
  try {
    const rows = await BlockedUser.findAll({
      where: { blockerId: userId },
      attributes: ['blockedId'],
      raw: true,
    });
    const ids = rows.map((r) => r.blockedId);
    return { success: true, blockedIds: ids };
  } catch (err) {
    logger.error('service:user', 'getBlockedUserIds failed', err);
    return { success: false, error: err.message || 'DB error' };
  }
}

async function isBlockedBetween(userA, userB) {
  // returns { aBlockedB: bool, bBlockedA: bool }
  try {
    const [aBlocked, bBlocked] = await Promise.all([
      BlockedUser.findOne({ where: { blockerId: userA, blockedId: userB } }),
      BlockedUser.findOne({ where: { blockerId: userB, blockedId: userA } }),
    ]);
    return { success: true, aBlockedB: !!aBlocked, bBlockedA: !!bBlocked };
  } catch (err) {
    logger.error('service:user', 'isBlockedBetween failed', err);
    return { success: false, error: err.message || 'DB error' };
  }
}

async function toggleBlock(blockerId, blockedId) {
  try {
    const existing = await BlockedUser.findOne({ where: { blockerId, blockedId } });
    if (existing) {
      await existing.destroy();
      logger.log('service:user', 'toggleBlock', { action: 'unblock', blockerId, blockedId });
      return { success: true, action: 'unblocked' };
    } else {
      await BlockedUser.create({ blockerId, blockedId });
      logger.log('service:user', 'toggleBlock', { action: 'block', blockerId, blockedId });
      return { success: true, action: 'blocked' };
    }
  } catch (err) {
    logger.error('service:user', 'toggleBlock failed', err);
    return { success: false, error: err.message || 'DB error' };
  }
}

async function updateLastSeen(userId) {
  try {
    await User.update({ lastSeen: new Date() }, { where: { id: userId } });
    logger.log('service:user', 'updateLastSeen', { userId });
    return { success: true };
  } catch (err) {
    logger.error('service:user', 'updateLastSeen failed', err);
    return { success: false, error: err.message || 'DB error' };
  }
}

module.exports = {
  getUserById,
  getBlockedUserIds,
  isBlockedBetween,
  toggleBlock,
  updateLastSeen,
};

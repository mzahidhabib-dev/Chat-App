// services/chat.service.js
const Chat = require("../models/Chat");
const { Op } = require('sequelize');
const logger = require("../utils/logger");
const AppError = require("../utils/AppError");

/**
 * Create message row
 * payload: { senderId, receiverId, message, type? }
 */
async function createMessage(payload) {
  try {
    logger.log("service:chat", "createMessage", payload);
    const msg = await Chat.create({
      senderId: payload.senderId,
      receiverId: payload.receiverId,
      message: payload.message,
      type: payload.type || null,
      status: "sent",
    });
    // return { success: true, message: msg };
    return { success: true, data: msg, error: null };
  } catch (err) {
    console.error("🔥 [service:chat] createMessage failed");
    console.error("Error message:", err.message);
    console.error("Full error object:", err);

    logger.error("service:chat", "createMessage failed", err.message);

    // return { success: false, error: err.message || 'DB error' };}
    return { success: false, data: null, error: err.message || "DB error" };
  }
}

/**
 * Update message status by id
 */
async function updateMessageStatus(messageId, status) {
  try {
    const [count] = await Chat.update({ status }, { where: { id: messageId } });
    logger.log("service:chat", "updateMessageStatus", {
      messageId,
      status,
      count,
    });
    return { success: true, affected: count };
  } catch (err) {
    logger.error("service:chat", "updateMessageStatus failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
    // return { success: false, error: err.message || 'DB error' };
  }
}

/**
 * Delete message (soft delete via paranoid=true -> set deletedAt)
 * Only allow sender to delete (controller/handler should check)
 */
async function deleteMessageForEveryone(messageId, senderId) {
  try {
    const msg = await Chat.findOne({ where: { id: messageId, senderId } });
    if (!msg) {
      return { success: false, error: "Message not found or not allowed" };
    }
    await msg.destroy(); // paranoid => set deletedAt
    logger.log("service:chat", "deleteMessageForEveryone", {
      messageId,
      senderId,
    });
    return { success: true };
  } catch (err) {
    logger.error("service:chat", "deleteMessageForEveryone failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
    // return { success: false, error: err.message || 'DB error' };
  }
}

/**
 * Mark clearedBy for messages between two users (add userId to clearedBy array)
 * This implements per-user "clear chat" view.
 */
async function clearChatForUser(userId, otherUserId) {
  try {
    logger.log("service:chat", "clearChatForUser", { userId, otherUserId });

    const messages = await Chat.findAll({
      where: {
        [Op.or]: [
          { senderId: userId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: userId },
        ],
        deletedAt: null,
      },
    });

    const updatePromises = messages.map((m) => {
      const clearedBy = Array.isArray(m.clearedBy)
        ? m.clearedBy
        : m.clearedBy || [];
      const normalized = clearedBy.map(String);
      if (!normalized.includes(String(userId))) {
        normalized.push(String(userId));
        return m.update({ clearedBy: normalized });
      }
      return Promise.resolve(null);
    });

    await Promise.all(updatePromises);
    return { success: true };
  } catch (err) {
    logger.error("service:chat", "clearChatForUser failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
    // return { success: false, error: err.message || 'DB error' };
  }
}

/**
 * Fetch chat messages between two users, apply clearedBy filter for requester


async function fetchMessagesForUser(
  requesterId,
  otherUserId,
  cursor = null,
  limit = 20,
) {
  try {
    logger.log("service:chat", "fetchMessagesForUser", {
      requesterId,
      otherUserId,
      cursor,
      limit,
    });

    
    const whereClause = {
      [Op.or]: [
        {
          [Op.and]: [{ senderId: requesterId }, { receiverId: otherUserId }],
        },
        {
          [Op.and]: [{ senderId: otherUserId }, { receiverId: requesterId }],
        },
      ],
    };

    console.log("👉 FINAL WHERE:", whereClause);

    const rows = await Chat.findAll({
      where: whereClause,
      order: [["id", "DESC"]],
      limit: 20,
      raw: true,
      // paranoid: false, // 🔥 test this
    });

    console.log("👉 rows:", rows.length);

    // 👉 Cursor logic
    // if (cursor) {
    //   whereClause.id = { [Op.lt]: cursor }; // fetch older messages
    // }

    // const rows = await Chat.findAll({
    //   where: whereClause,
    //   order: [["id", "DESC"]],
    //   limit: parseInt(limit),
    //   raw: true,
    //   paranoid: false, // 👈 ADD THIS
    // });

    console.log("👉 rows from DB:", rows.length);

    // Apply clearedBy filter
    const filtered = rows.filter((r) => {
      if (!r.clearedBy) return true;

      let cleared = [];
      try {
        cleared = Array.isArray(r.clearedBy)
          ? r.clearedBy
          : JSON.parse(r.clearedBy || "[]");
      } catch {
        cleared = [];
      }

      return !cleared.map(String).includes(String(requesterId));
    });

    // reverse for UI (old → new)
    const messages = filtered.reverse();

    return {
      success: true,
      messages,
      nextCursor: messages.length ? messages[0].id : null, // oldest message id
      hasMore: rows.length === limit,
    };
  } catch (err) {
    logger.error("service:chat", "fetchMessagesForUser failed", err);
    return { success: false, error: err.message || "DB error" };
  }
}*/


async function fetchMessagesForUser(
  requesterId,
  otherUserId,
  cursor = null,
  limit = 20,
) {
  try {
    requesterId = Number(requesterId);
    otherUserId = Number(otherUserId);
    limit = parseInt(limit);

    logger.log("service:chat", "fetchMessagesForUser", {
      requesterId,
      otherUserId,
      cursor,
      limit,
    });

    const whereClause = {
      [Op.or]: [
        {
          [Op.and]: [{ senderId: requesterId }, { receiverId: otherUserId }],
        },
        {
          [Op.and]: [{ senderId: otherUserId }, { receiverId: requesterId }],
        },
      ],
    };

    if (cursor) {
      whereClause.id = { [Op.lt]: Number(cursor) };
    }

    const rows = await Chat.findAll({
      where: whereClause,
      order: [["id", "DESC"]],
      limit,
      raw: true,
    });

    const filtered = rows.filter((r) => {
      if (!r.clearedBy) return true;

      let cleared = [];
      try {
        cleared = Array.isArray(r.clearedBy)
          ? r.clearedBy
          : JSON.parse(r.clearedBy || "[]");
      } catch {
        cleared = [];
      }

      return !cleared.map(String).includes(String(requesterId));
    });

    const messages = filtered.reverse();

    return {
      success: true,
      messages,
      nextCursor: messages.length ? messages[0].id : null,
      hasMore: rows.length === limit && messages.length > 0,
    };
  } catch (err) {
    logger.error("service:chat", "fetchMessagesForUser failed", err);
    return { success: false, error: err.message || "DB error" };
  }
}





/**
 * Mark messages as seen (update status to 'seen' for messages from other->requester)
 */
async function markMessagesAsSeen(viewerId, otherUserId) {
  try {
    logger.log("service:chat", "markMessagesAsSeen", { viewerId, otherUserId });
    const [count] = await Chat.update(
      { status: "seen" },
      {
        where: {
          senderId: otherUserId,
          receiverId: viewerId,
          status: { [Op.ne]: "seen" },
        },
      },
    );
    return { success: true, affected: count };
  } catch (err) {
    logger.error("service:chat", "markMessagesAsSeen failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
    // return { success: false, error: err.message || 'DB error' };
  }
}

module.exports = {
  createMessage,
  updateMessageStatus,
  deleteMessageForEveryone,
  clearChatForUser,
  fetchMessagesForUser,
  markMessagesAsSeen,
};

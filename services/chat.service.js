// services/chat.service.js
const { Op } = require("sequelize");
const {
  Conversation,
  ConversationParticipant,
  User,
  Message,
} = require("../models/associations");
const logger = require("../utils/logger");
const AppError = require("../utils/AppError");

const findConversationBetween = async (userA, userB) => {
  const rows = await ConversationParticipant.findAll({
    where: { userId: { [Op.in]: [userA, userB] } },
    attributes: ["conversationId", "userId"],
    raw: true,
  });

  const map = new Map();
  rows.forEach((r) => {
    const list = map.get(r.conversationId) || new Set();
    list.add(String(r.userId));
    map.set(r.conversationId, list);
  });

  for (const [conversationId, set] of map.entries()) {
    if (set.has(String(userA)) && set.has(String(userB))) {
      return conversationId;
    }
  }

  return null;
};

const getOrCreateConversation = async (userA, userB) => {
  let conversationId = await findConversationBetween(userA, userB);
  if (conversationId) return conversationId;

  const convo = await Conversation.create({ type: "private" });
  await ConversationParticipant.bulkCreate([
    { conversationId: convo.id, userId: userA },
    { conversationId: convo.id, userId: userB },
  ]);
  return convo.id;
};

/**
 * Create message row
 * payload: { senderId, receiverId, message, type? }
 */
async function createMessage(payload) {
  try {
    logger.log("service:chat", "createMessage", payload);

    const conversationId = await getOrCreateConversation(
      Number(payload.senderId),
      Number(payload.receiverId),
    );

    const msg = await Message.create({
      conversationId,
      senderId: payload.senderId,
      message: payload.message,
      type: payload.type || "text",
      status: "sent",
    });

    await Conversation.update(
      {
        lastMessageId: msg.id,
        lastMessageText: msg.message,
        lastMessageAt: msg.createdAt,
      },
      { where: { id: conversationId } },
    );

    return { success: true, data: msg, error: null };
  } catch (err) {
    logger.error("service:chat", "createMessage failed", err.message || err);
    return { success: false, data: null, error: err.message || "DB error" };
  }
}

/**
 * Update message status by id
 */
async function updateMessageStatus(messageId, status) {
  try {
    const [count] = await Message.update({ status }, { where: { id: messageId } });
    logger.log("service:chat", "updateMessageStatus", {
      messageId,
      status,
      count,
    });
    return { success: true, affected: count };
  } catch (err) {
    logger.error("service:chat", "updateMessageStatus failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
  }
}

/**
 * Delete message (soft delete)
 */
async function deleteMessageForEveryone(messageId, senderId) {
  try {
    const msg = await Message.findOne({ where: { id: messageId, senderId } });
    if (!msg) {
      return { success: false, error: "Message not found or not allowed" };
    }

    await msg.update({ isDeleted: true,  });

    // If last message, update conversation preview
    if (msg.conversationId) {
      const convo = await Conversation.findOne({
        where: { id: msg.conversationId },
        attributes: ["id", "lastMessageId"],
        raw: true,
      });
      if (convo && Number(convo.lastMessageId) === Number(msg.id)) {
        await Conversation.update(
          { lastMessageText: "Message deleted" },
          { where: { id: msg.conversationId } },
        );
      }
    }

    logger.log("service:chat", "deleteMessageForEveryone", {
      messageId,
      senderId,
    });
    return { success: true };
  } catch (err) {
    logger.error("service:chat", "deleteMessageForEveryone failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
  }
}

/**
 * Mark clearedBy for messages between two users
 */
async function clearChatForUser(userId, otherUserId) {
  try {
    logger.log("service:chat", "clearChatForUser", { userId, otherUserId });

    const conversationId = await findConversationBetween(userId, otherUserId);
    if (!conversationId) return { success: true };

    await ConversationParticipant.update(
      { clearedAt: new Date() },
      { where: { conversationId, userId } },
    );
    return { success: true };
  } catch (err) {
    logger.error("service:chat", "clearChatForUser failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
  }
}

/**
 * Fetch chat messages between two users
 */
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

    logger.log("💝service:chat", "fetchMessagesForUser:start", {
      requesterId,
      otherUserId,
      cursor,
      limit,
    });

    const conversationId = await findConversationBetween(
      requesterId,
      otherUserId,
    );
    logger.log("💝service:chat", "fetchMessagesForUser:conversation", {
      requesterId,
      otherUserId,
      conversationId,
    });
    if (!conversationId) {
      return { success: true, messages: [], nextCursor: null, hasMore: false };
    }

    const whereClause = { conversationId, isDeleted: false };
    const participant = await ConversationParticipant.findOne({
      where: { conversationId, userId: requesterId },
      attributes: ["clearedAt"],
      raw: true,
    });
    if (participant?.clearedAt) {
      whereClause.createdAt = { [Op.gt]: new Date(participant.clearedAt) };
    }
    if (cursor) {
      whereClause.id = { [Op.lt]: Number(cursor) };
    }

    const rows = await Message.findAll({
      where: whereClause,
      order: [["id", "DESC"]],
      limit,
      raw: true,
    });
    logger.log("💝service:chat", "fetchMessagesForUser:rows", {
      count: rows.length,
      oldestId: rows.length ? rows[rows.length - 1].id : null,
      newestId: rows.length ? rows[0].id : null,
    });
    const messages = rows.reverse();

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

    const conversationId = await findConversationBetween(
      viewerId,
      otherUserId,
    );
    if (!conversationId) {
      return { success: true, affected: 0, ids: [] };
    }

    const self = await ConversationParticipant.findOne({
      where: { conversationId, userId: viewerId },
      attributes: ["lastReadMessageId"],
      raw: true,
    });

    const rows = await Message.findAll({
      where: {
        conversationId,
        senderId: otherUserId,
        isDeleted: false,
      },
      attributes: ["id"],
      raw: true,
    });

    const lastReadId = self?.lastReadMessageId || 0;
    const ids = rows.map((r) => r.id).filter((id) => id > lastReadId);
    if (ids.length === 0) {
      return { success: true, affected: 0, ids: [] };
    }

    const convo = await Conversation.findOne({
      where: { id: conversationId },
      attributes: ["lastMessageId"],
      raw: true,
    });
    await ConversationParticipant.update(
      { lastReadMessageId: convo?.lastMessageId || lastReadId },
      { where: { conversationId, userId: viewerId } },
    );

    return { success: true, affected: ids.length, ids };
  } catch (err) {
    logger.error("service:chat", "markMessagesAsSeen failed", err);
    return { success: false, data: null, error: err.message || "DB error" };
  }
}

/**
 * Fetch conversations for a user (chat list)
 */
async function fetchUserConversations(userId) {
  try {
    const links = await ConversationParticipant.findAll({
      where: { userId },
      attributes: ["conversationId"],
      raw: true,
    });

    const conversationIds = links.map((l) => l.conversationId);
    if (conversationIds.length === 0) return [];

    const conversations = await Conversation.findAll({
      where: { id: conversationIds },
      include: [
        {
          model: ConversationParticipant,
          include: [
            {
              model: User,
              attributes: ["id", "name", "email", "dp", "online", "lastSeen"],
            },
          ],
        },
      ],
      order: [["lastMessageAt", "DESC"]],
    });

    const results = await Promise.all(
      conversations.map(async (conv) => {
        const c = conv.get({ plain: true });
        const participants =
          c.ConversationParticipants || c.conversationParticipants || [];
        const self = participants.find(
          (p) => String(p.userId) === String(userId),
        );
        const other = participants.find(
          (p) => String(p.userId) !== String(userId),
        );

        const lastReadId = self?.lastReadMessageId || 0;
        const clearedAt = self?.clearedAt ? new Date(self.clearedAt) : null;
        const lastMessageAt = c.lastMessageAt ? new Date(c.lastMessageAt) : null;
        const unreadCount = await Message.count({
          where: {
            conversationId: c.id,
            senderId: { [Op.ne]: userId },
            id: { [Op.gt]: lastReadId },
          },
        });

        const isClearedForUser =
          clearedAt && lastMessageAt && lastMessageAt <= clearedAt;

        const previewText = isClearedForUser
          ? "Chat cleared"
          : c.lastMessageText;

        const previewAt = isClearedForUser ? null : c.lastMessageAt;

        return {
          conversationId: c.id,
          type: c.type,
          lastMessageId: c.lastMessageId,
          lastMessageText: previewText,
          lastMessageAt: previewAt,
          unreadCount: isClearedForUser ? 0 : unreadCount,
          otherUser: other?.User || null,
        };
      }),
    );

    return results;
  } catch (err) {
    logger.error("service:chat", "fetchUserConversations failed", err);
    throw err;
  }
}

/**
 * Mark conversation as read for a user
 */
async function markConversationRead(userId, conversationId) {
  const convo = await Conversation.findOne({
    where: { id: conversationId },
    attributes: ["id", "lastMessageId"],
    raw: true,
  });

  if (!convo) {
    return { success: false, error: "Conversation not found" };
  }

  await ConversationParticipant.update(
    { lastReadMessageId: convo.lastMessageId || 0 },
    { where: { conversationId, userId } },
  );

  return { success: true };
}

/**
 * Mark pending messages as delivered for a user who just came online.
 */
async function markPendingDeliveredForUser(userId) {
  try {
    const links = await ConversationParticipant.findAll({
      where: { userId },
      attributes: ["conversationId"],
      raw: true,
    });

    const conversationIds = links.map((l) => l.conversationId);
    if (conversationIds.length === 0) {
      return { success: true, updated: 0, items: [] };
    }

    const rows = await Message.findAll({
      where: {
        conversationId: { [Op.in]: conversationIds },
        senderId: { [Op.ne]: userId },
        status: "sent",
        isDeleted: false,
      },
      attributes: ["id", "senderId"],
      raw: true,
    });

    const ids = rows.map((r) => r.id);
    if (ids.length === 0) {
      return { success: true, updated: 0, items: [] };
    }

    const [count] = await Message.update(
      { status: "delivered" },
      { where: { id: { [Op.in]: ids } } },
    );

    return { success: true, updated: count, items: rows };
  } catch (err) {
    logger.error("service:chat", "markPendingDeliveredForUser failed", err);
    return { success: false, error: err.message || "DB error" };
  }
}

module.exports = {
  createMessage,
  updateMessageStatus,
  deleteMessageForEveryone,
  clearChatForUser,
  fetchMessagesForUser,
  fetchUserConversations,
  markConversationRead,
  markMessagesAsSeen,
  markPendingDeliveredForUser,
};

// controllers/message.controller.js
const chatService = require("../services/chat.service");
const logger = require("../utils/logger");

exports.sendMessage = async (req, res) => {
  try {
    const { senderId, receiverId, message } = req.body;
    if (!senderId || !receiverId || !message) {
      return res
        .status(400)
        .json({
          success: false,
          message: "senderId, receiverId, message required",
        });
    }
    const saved = await chatService.createMessage({
      senderId,
      receiverId,
      message,
    });
    if (!saved.success)
      return res.status(500).json({ success: false, message: saved.error });
    return res.json({ success: true, message: saved.data });
    // return res.json({ success: true, message: saved.data });
  } catch (err) {
    logger.error("controller:message", "sendMessage failed", err);
    return res.status(500).json({ success: false, message: "Internal error" });
  }
};

exports.fetchMessages = async (req, res) => {
  try {
    const { senderId, receiverId } = req.query;
    if (!senderId || !receiverId)
      return res
        .status(400)
        .json({ success: false, message: "senderId and receiverId required" });
    const data = await chatService.fetchMessagesForUser(senderId, receiverId);
    if (!data.success)
      return res.status(500).json({ success: false, message: data.error });
    return res.json({ success: true, messages: data.messages });
  } catch (err) {
    logger.error("controller:message", "fetchMessages failed", err);
    return res.status(500).json({ success: false, message: "Internal error" });
  }
};


exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { senderId } = req.body;
    if (!messageId || !senderId)
      return res
        .status(400)
        .json({ success: false, message: "messageId and senderId required" });
    const r = await chatService.deleteMessageForEveryone(messageId, senderId);
    if (!r.success)
      return res.status(400).json({ success: false, message: r.error });
    return res.json({ success: true });
  } catch (err) {
    logger.error("controller:message", "deleteMessage failed", err);
    return res.status(500).json({ success: false, message: "Internal error" });
  }
};

exports.clearChat = async (req, res) => {
  try {
    const { userId, otherUserId } = req.body;
    if (!userId || !otherUserId)
      return res
        .status(400)
        .json({ success: false, message: "userId and otherUserId required" });
    const r = await chatService.clearChatForUser(userId, otherUserId);
    if (!r.success)
      return res.status(500).json({ success: false, message: r.error });
    return res.json({ success: true });
  } catch (err) {
    logger.error("controller:message", "clearChat failed", err);
    return res.status(500).json({ success: false, message: "Internal error" });
  }
};


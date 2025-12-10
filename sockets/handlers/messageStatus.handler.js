// sockets/handlers/messageStatus.handler.js
const events = require('../../utils/events');
const logger = require('../../utils/logger');
const chatService = require('../../services/chat.service');
const Chat = require('../../models/Chat');

module.exports = function messageStatusHandler(io, socket, socketState) {
  socket.on(events.MARK_AS_SEEN, async ({ senderId, receiverId }) => {
    // senderId = viewer (who saw messages), receiverId = other user (original sender)
    try {
      logger.log('socket:status', 'mark_as_seen', { viewerId: senderId, otherUserId: receiverId });
      const res = await chatService.markMessagesAsSeen(senderId, receiverId);
      if (!res.success) {
        logger.warn('socket:status', 'mark_as_seen DB update not successful', res.error);
      }

      // Fetch message ids that were updated and notify original sender sockets
      // For simplicity, we fetch messages with status 'seen' between them (could optimize)
      // Notify other user (original sender)
      const senderSockets = socketState.getSockets(String(receiverId));
      if (senderSockets && senderSockets.length > 0) {
        // Notify with message_status_updated for each message id
        // We'll query DB for ids (reuse chatService)
        // But to avoid extra service function we will fetch directly here (lightweight)
        const rows = await Chat.findAll({
          where: { senderId: receiverId, receiverId: senderId, status: 'seen' },
          attributes: ['id'],
          raw: true,
        });
        rows.forEach((r) => {
          senderSockets.forEach((sid) => {
            io.to(sid).emit(events.MESSAGE_STATUS_UPDATED, { messageId: r.id, status: 'seen' });
          });
        });
      }
    } catch (err) {
      logger.error('socket:status', 'mark_as_seen failed', err);
    }
  });
};

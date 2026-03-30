// sockets/handlers/messageStatus.handler.js
const events = require('../../utils/events');
const logger = require('../../utils/logger');
const chatService = require('../../services/chat.service');

module.exports = function messageStatusHandler(io, socket, socketState) {
  socket.on(events.MARK_AS_SEEN, async ({ senderId, receiverId }) => {
    // senderId = viewer (who saw messages), receiverId = other user (original sender)
    try {
      logger.log('socket:status', 'mark_as_seen', { viewerId: senderId, otherUserId: receiverId });
      const res = await chatService.markMessagesAsSeen(senderId, receiverId);
      if (!res.success) {
        logger.warn('socket:status', 'mark_as_seen DB update not successful', res.error);
      }

      const senderSockets = socketState.getSockets(String(receiverId));
      if (senderSockets && senderSockets.length > 0 && res?.ids?.length) {
        res.ids.forEach((id) => {
          senderSockets.forEach((sid) => {
            io.to(sid).emit(events.MESSAGE_STATUS_UPDATED, {
              messageId: id,
              status: "seen",
            });
          });
        });
      }
    } catch (err) {
      logger.error('socket:status', 'mark_as_seen failed', err);
    }
  });
};

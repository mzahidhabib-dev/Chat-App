// sockets/handlers/block.handler.js
const events = require("../../utils/events");
const logger = require("../../utils/logger");
const userService = require("../../services/user.service");

module.exports = function blockHandler(io, socket, socketState) {
  socket.on(events.TOGGLE_BLOCK, async ({ senderId, receiverId }) => {
    try {
      if (!senderId || !receiverId) return;
      const res = await userService.toggleBlock(senderId, receiverId);
      if (!res.success) {
        socket.emit(events.BLOCK_STATUS_UPDATED, { error: res.error });
        return;
      }

      // Notify both parties if online
      const senderSockets = socketState.getSockets(String(senderId));
      const recvSockets = socketState.getSockets(String(receiverId));

      const action = res.action; // 'blocked' or 'unblocked'

      senderSockets.forEach((sid) => {
        io.to(sid).emit(events.BLOCK_STATUS_UPDATED, {
          youBlockedReceiver: action === "blocked",
          isBlockedByReceiver: false,
          action,
          initiator: senderId,
        });
      });

      recvSockets.forEach((sid) => {
        io.to(sid).emit(events.BLOCK_STATUS_UPDATED, {
          youBlockedReceiver: false,
          isBlockedByReceiver: action === "blocked",
          action,
          initiator: senderId,
        });
      });

      logger.log("socket:block", "toggle_block completed", {
        senderId,
        receiverId,
        action,
      });
    } catch (err) {
      logger.error("socket:block", "toggle_block handler failed", err);
    }
  });
};

// sockets/handlers/typing.handler.js
const events = require("../../utils/events");
const logger = require("../../utils/logger");
const userService = require("../../services/user.service");

module.exports = function typingHandler(io, socket, socketState) {
  socket.on(events.TYPING, async ({ senderId, receiverId }) => {
    try {
      if (!senderId || !receiverId) return;
      logger.log("socket:typing", "typing", { senderId, receiverId });

      const interaction = await userService.canUsersInteract(
        senderId,
        receiverId,
      );

      if (!interaction.success || !interaction.allowed) return;

      const recvSockets = socketState.getSockets(String(receiverId));
      recvSockets.forEach((sid) =>
        io.to(sid).emit(events.TYPING, parseInt(senderId)),
      );
    } catch (err) {
      logger.error("socket:typing", "typing handler failed", err);
    }
  });

  socket.on(events.STOP_TYPING, ({ senderId, receiverId }) => {
    try {
      if (!senderId || !receiverId) return;
      const recvSockets = socketState.getSockets(String(receiverId));
      recvSockets.forEach((sid) =>
        io.to(sid).emit(events.STOP_TYPING, parseInt(senderId)),
      );
    } catch (err) {
      logger.error("socket:typing", "stop_typing failed", err);
    }
  });
};

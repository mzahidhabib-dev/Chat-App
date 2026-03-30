// sockets/handlers/userInfo.handler.js
const events = require("../../utils/events");
const logger = require("../../utils/logger");
const userService = require("../../services/user.service");

module.exports = function userInfoHandler(io, socket, socketState) {
  // Expect payload: { senderId, receiverId }
  socket.on(events.GET_USER_INFO, async ({ senderId, receiverId } = {}) => {
    try {
      // basic validation
      if (!senderId || !receiverId) {
        socket.emit(events.USER_INFO_RESULT, {
          success: false,
          message: "senderId and receiverId required",
        });
        return;
      }

      // fetch receiver user record using existing userService
      const userRes = await userService.getUserById(receiverId);
      if (!userRes || !userRes.success) {
        logger.warn("socket:userInfo", "getUserById failed", {
          receiverId,
          err: userRes && userRes.error,
        });
        // return a normalized receiver object (frontend expects success true to proceed)
        socket.emit(events.USER_INFO_RESULT, {
          success: true,
          receiver: {
            id: receiverId,
            name: null,
            dp: null,
            lastSeen: null,
            online: !!socketState.isOnline(receiverId),
          },
          isBlockedByReceiver: false,
          youBlockedReceiver: false,
        });
        return;
      }

      const receiver = userRes.user || null;

      // determine block status between sender and receiver (use your existing service)
      const interaction = await userService.canUsersInteract(
        senderId,
        receiverId,
      );
      const isBlockedByReceiver =
        interaction && interaction.success ? !!interaction.bBlockedA : false;
      const youBlockedReceiver =
        interaction && interaction.success ? !!interaction.aBlockedB : false;

      // check online status from socketState
      const online = !!socketState.isOnline(receiverId);

      // Build normalized receiver payload (only expose safe fields)
      const payloadReceiver = receiver
        ? {
            id: receiver.id,
            name: receiver.name || null,
            dp: receiver.dp || null,
            lastSeen: receiver.lastSeen || null,
            online,
          }
        : {
            id: receiverId,
            name: null,
            dp: null,
            lastSeen: null,
            online,
          };

      socket.emit(events.USER_INFO_RESULT, {
        success: true,
        receiver: payloadReceiver,
        isBlockedByReceiver,
        youBlockedReceiver,
      });
    } catch (err) {
      logger.error("socket:userInfo", "GET_USER_INFO handler failed", err);
      socket.emit(events.USER_INFO_RESULT, {
        success: false,
        message: "Failed to fetch user info",
      });
    }
  });
};

// sockets/handlers/connection.handler.js
const events = require("../../utils/events");
const logger = require("../../utils/logger");
const userService = require("../../services/user.service");
const chatService = require("../../services/chat.service");

module.exports = function connectionHandler(io, socket, socketState) {
  // register_user event: adds socket id to state and notifies others if not blocked
  socket.on(events.REGISTER_USER, async (userId) => {
    try {
      if (!userId) return;
      const uid = String(userId);
      logger.log("socket:connection", "register_user", {
        socketId: socket.id,
        userId: uid,
      });
      socket.userId = uid;
      socketState.addSocket(uid, socket.id);

      // Mark pending messages as delivered for this user and notify senders
      const deliveredRes = await chatService.markPendingDeliveredForUser(uid);
      if (deliveredRes.success && deliveredRes.items.length) {
        deliveredRes.items.forEach((item) => {
          const senderSockets = socketState.getSockets(String(item.senderId));
          senderSockets.forEach((sid) => {
            io.to(sid).emit(events.MESSAGE_STATUS_UPDATED, {
              messageId: item.id,
              status: "delivered",
            });
          });
        });
      }

      // notify other online users who are not blocked
      // build list of other users and check block relations (expensive but okay for small scale)
      const allOnline = Array.from(socketState.onlineUsers.keys()).filter(
        (k) => k !== uid,
      );

      for (const otherId of allOnline) {
        const interaction = await userService.canUsersInteract(otherId, uid);

        if (!interaction.success) continue;

        const otherBlockedMe = interaction.aBlockedB;
        const iBlockedOther = interaction.bBlockedA;

        if (!otherBlockedMe && !iBlockedOther) {
          const sockets = socketState.getSockets(otherId);
          sockets.forEach((sid) => {
            io.to(sid).emit(events.USER_ONLINE, parseInt(uid));
          });
        }
      }

      // Also inform this socket about who is online (filter blocked ones)
      for (const otherId of allOnline) {
        const blockRes = await userService.canUsersInteract(uid, otherId);
        const theyBlockedMe = blockRes.success ? blockRes.bBlockedA : false;
        const iBlockedThem = blockRes.success ? blockRes.aBlockedB : false;
        if (!theyBlockedMe && !iBlockedThem) {
          const sockets = socketState.getSockets(otherId);
          if (sockets.length)
            socket.emit(events.USER_ONLINE, parseInt(otherId));
        }
      }
    } catch (err) {
      logger.error("socket:connection", "register_user handler failed", err);
    }
  });

  socket.on("disconnect", async () => {
    try {
      const uid = socket.userId;
      logger.log("socket:connection", "disconnect", {
        socketId: socket.id,
        userId: uid,
      });
      if (uid) {
        socketState.removeSocket(uid, socket.id);
        socketState.clearActiveChat(socket.id);

        // update lastSeen in DB
        try {
          await userService.updateLastSeen(uid);
        } catch (e) {
          logger.warn("socket:connection", "updateLastSeen failed", e.message);
        }

        // notify others who are not blocking this user
        // simple broadcast to all other sockets excluding blocked ones
        const allOnline = Array.from(socketState.onlineUsers.keys());
        for (const otherId of allOnline) {
          try {
            const blockRes = await userService.canUsersInteract(otherId, uid);
            const otherBlockedMe = blockRes.success
              ? blockRes.aBlockedB
              : false;
            if (!otherBlockedMe) {
              const sockets = socketState.getSockets(otherId);
              sockets.forEach((sid) => {
                io.to(sid).emit(events.USER_OFFLINE, parseInt(uid));
              });
            }
          } catch (e) {
            logger.warn(
              "socket:connection",
              "error notifying offline",
              e.message,
            );
          }
        }
      }
    } catch (err) {
      logger.error("socket:connection", "disconnect handler failed", err);
    }
  });
};

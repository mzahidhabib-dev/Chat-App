// sockets/handlers/message.handler.js
const events = require("../../utils/events");
const logger = require("../../utils/logger");
const chatService = require("../../services/chat.service");
const userService = require("../../services/user.service");

const emitToSockets = (io, sockets = [], event, payload, logScope = "socket") => {
  if (!Array.isArray(sockets) || sockets.length === 0) return;
  sockets.forEach((socketId) => {
    io.to(socketId).emit(event, payload);
  });
};

module.exports = function messageHandler(io, socket, socketState) {
  socket.on(events.ACTIVE_CHAT, ({ otherUserId } = {}) => {
    try {
      socketState.setActiveChat(socket.id, otherUserId || null);
    } catch (err) {
      logger.warn("socket:message", "active_chat failed", err);
    }
  });

  //updated
  socket.on(events.SEND_MESSAGE, async ({ senderId, receiverId, message }) => {
    try {
      if (!senderId || !receiverId || !message) {
        socket.emit(events.ERROR, {
          message: "senderId, receiverId and message required",
        });
        return;
      }

      // 1. Check block
      // const blockRes = await userService.isBlockedBetween(senderId, receiverId);
      // if (!blockRes.success) {
      //   socket.emit(events.ERROR, { message: 'Block check failed' });
      //   return;
      // }
      const interaction = await userService.canUsersInteract(
        senderId,
        receiverId,
      );

      if (!interaction.success) {
        socket.emit(events.ERROR, { message: "Failed to check block status" });
        return;
      }

      if (!interaction.allowed) {
        const saved = await chatService.createMessage({
          senderId,
          receiverId,
          message,
        });

        if (saved.success) {
          socket.emit(events.NEW_MESSAGE, saved.data);
        }

        return;
      }

      const { aBlockedB, bBlockedA } = interaction;

      // 2. Save message (ALWAYS)
      const saveRes = await chatService.createMessage({
        senderId,
        receiverId,
        message,
      });
      if (!saveRes.success) {
        socket.emit(events.ERROR, { message: "Message save failed" });
        return;
      }

      let msg = saveRes.data.toJSON ? saveRes.data.toJSON() : saveRes.data;

      const senderSockets = socketState.getSockets(String(senderId));
      const receiverSockets = socketState.getSockets(String(receiverId));

      // 3. Emit to sender (ALWAYS)
      emitToSockets(
        io,
        senderSockets,
        events.NEW_MESSAGE,
        msg,
        "socket:message",
      );

      // 4. If blocked → stop here
      if (aBlockedB || bBlockedA) {
        return;
      }

      // 5. If receiver online → deliver
      if (receiverSockets.length > 0) {
        await chatService.updateMessageStatus(msg.id, "delivered");
        msg.status = "delivered";

        // Emit to receiver
        emitToSockets(
          io,
          receiverSockets,
          events.NEW_MESSAGE,
          msg,
          "socket:message",
        );

        // Emit status to sender
        emitToSockets(
          io,
          senderSockets,
          events.MESSAGE_STATUS_UPDATED,
          {
            messageId: msg.id,
            status: "delivered",
          },
          "socket:message",
        );

        // If receiver actively viewing this chat, mark as seen
        if (socketState.isUserActiveWith(receiverId, senderId)) {
          const seenRes = await chatService.markMessagesAsSeen(
            receiverId,
            senderId,
          );
          if (seenRes?.ids?.length) {
            emitToSockets(
              io,
              senderSockets,
              events.MESSAGE_STATUS_UPDATED,
              {
                messageId: msg.id,
                status: "seen",
              },
              "socket:message",
            );
          }
        }
      }
    } catch (err) {
      logger.error("socket:message", "send_message failed", err);
      socket.emit(events.ERROR, { message: "Internal server error" });
    }
  });

  
  socket.on(
    events.DELETE_MESSAGE,
    async ({ messageId, senderId, receiverId }) => {
      try {
        logger.log("socket:message", "delete_message received", {
          messageId,
          senderId,
          receiverId,
        });

        const res = await chatService.deleteMessageForEveryone(
          messageId,
          senderId,
        );
        if (!res.success) {
          socket.emit(events.ERROR, { message: res.error || "Delete failed" });
          return;
        }

        // notify both sides
        const recvSockets = socketState.getSockets(String(receiverId));
        const senderSockets = socketState.getSockets(String(senderId));

        const payload = {
          messageId,
          conversationId: res.conversationId || null,
          wasLast: !!res.wasLast,
        };
        recvSockets.forEach((sid) =>
          io.to(sid).emit(events.MESSAGE_DELETED, payload),
        );
        senderSockets.forEach((sid) =>
          io.to(sid).emit(events.MESSAGE_DELETED, payload),
        );
      } catch (err) {
        logger.error("socket:message", "delete_message handler failed", err);
        socket.emit(events.ERROR, { message: "Internal server error" });
      }
    },
  );

  socket.on(
    events.DELETE_MESSAGE_FOR_ME,
    async ({ messageId, userId }) => {
      try {
        logger.log("socket:message", "delete_message_for_me received", {
          messageId,
          userId,
        });

        const res = await chatService.deleteMessageForMe(messageId, userId);
        if (!res.success) {
          socket.emit(events.ERROR, { message: res.error || "Delete failed" });
          return;
        }

        const userSockets = socketState.getSockets(String(userId));
        userSockets.forEach((sid) =>
          io.to(sid).emit(events.MESSAGE_DELETED_FOR_ME, { messageId }),
        );
      } catch (err) {
        logger.error("socket:message", "delete_message_for_me handler failed", err);
        socket.emit(events.ERROR, { message: "Internal server error" });
      }
    },
  );

  // clear_chat
  socket.on(events.CLEAR_CHAT, async ({ senderId, receiverId }) => {
    try {
      logger.log("socket:message", "clear_chat", { senderId, receiverId });
      const res = await chatService.clearChatForUser(senderId, receiverId);
      if (!res.success) {
        socket.emit(events.CHAT_CLEARED, { success: false });
        return;
      }
      socket.emit(events.CHAT_CLEARED, { success: true });
    } catch (err) {
      logger.error("socket:message", "clear_chat failed", err);
      socket.emit(events.CHAT_CLEARED, { success: false });
    }
  });

  // fetch_messages updated with pagination
  socket.on(events.FETCH_MESSAGES, async ({ senderId, receiverId, cursor, limit }) => {
  try {
    if (!senderId || !receiverId) return;
    logger.log("socket:message", "fetch_messages", {
      senderId,
      receiverId,
      cursor,
      limit,
    });

    const res = await chatService.fetchMessagesForUser(
      senderId,
      receiverId,
      cursor,
      limit || 20
    );

    if (!res.success) {
      socket.emit(events.CHAT_MESSAGES, {
        success: false,
        message: res.error,
      });
      return;
    }

    socket.emit(events.CHAT_MESSAGES, {
      success: true,
      messages: res.messages,
      nextCursor: res.nextCursor,
      hasMore: res.hasMore,
      otherLastReadId: res.otherLastReadId || 0,
    });
  } catch (err) {
    logger.error("socket:message", "fetch_messages failed", err);
    socket.emit(events.CHAT_MESSAGES, {
      success: false,
      message: "Internal server error",
    });
  }
});

};

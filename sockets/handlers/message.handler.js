// sockets/handlers/message.handler.js
const events = require('../../utils/events');
const logger = require('../../utils/logger');
const chatService = require('../../services/chat.service');
const userService = require('../../services/user.service');

module.exports = function messageHandler(io, socket, socketState) {
  // send_message
socket.on(events.SEND_MESSAGE, async ({ senderId, receiverId, message }) => {
  try {
    if (!senderId || !receiverId || !message) {
      socket.emit(events.ERROR, { message: 'senderId, receiverId and message required' });
      return;
    }

    logger.log('socket:message', 'send_message received', { senderId, receiverId, message });

    // Check block relations
    const blocks = await userService.isBlockedBetween(senderId, receiverId);
    if (!blocks.success) {
      socket.emit(events.ERROR, { message: 'Failed to check block status' });
      return;
    }

    // If either blocked the other -> do not deliver, but still save with status 'sent' (silent single tick)
    if (blocks.aBlockedB || blocks.bBlockedA) {
      const saved = await chatService.createMessage({ senderId, receiverId, message });
      if (saved.success) {
        socket.emit(events.NEW_MESSAGE, saved.message);
        logger.log('socket:message', 'blocked flow - message saved but not delivered', saved.message);
      } else {
        socket.emit(events.ERROR, { message: 'Failed to save message' });
      }
      return;
    }

    // Normal flow: save message then deliver if receiver online
    const saved = await chatService.createMessage({ senderId, receiverId, message });
    if (!saved.success) {
      socket.emit(events.ERROR, { message: saved.error || 'Failed to save message' });
      return;
    }

    // ⚙️ Added: confirmation after save
    logger.log('socket:message', 'message saved successfully', saved.message);

    const msgObj = saved.message.toJSON ? saved.message.toJSON() : saved.message;
    logger.log('socket:message', 'msgObj after create', msgObj);

    const recvSockets = socketState.getSockets(String(receiverId));
    logger.log('socket:message', 'receiver sockets', recvSockets); // ⚙️ Added

    if (recvSockets && recvSockets.length > 0) {
      logger.log('socket:message', 'receiver is online, delivering message', {
        receiverId,
        sockets: recvSockets,
      }); // ⚙️ Added

      // update DB status -> delivered
      await chatService.updateMessageStatus(msgObj.id, 'delivered');
      msgObj.status = 'delivered';
      logger.log('socket:message', 'status updated to delivered'); // ⚙️ Added

      // Emit to receiver sockets
      recvSockets.forEach((sid) => {
        logger.log('socket:message', 'emitting NEW_MESSAGE to receiver', { sid, msgId: msgObj.id }); // ⚙️ Added
        io.to(sid).emit(events.NEW_MESSAGE, msgObj);
      });

      // Emit status back to sender sockets (all)
      const senderSockets = socketState.getSockets(String(senderId));
      logger.log('socket:message', 'sender sockets for delivery update', senderSockets); // ⚙️ Added
      senderSockets.forEach((sid) => {
        io.to(sid).emit(events.MESSAGE_STATUS_UPDATED, { messageId: msgObj.id, status: 'delivered' });
      });
    } else {
      logger.log('socket:message', 'receiver offline, keeping status=sent'); // ⚙️ Added
    }

    // Emit the new message to the sender (so they can render optimistic)
    const senderSockets = socketState.getSockets(String(senderId));
    logger.log('socket:message', 'emitting NEW_MESSAGE to sender sockets', senderSockets); // ⚙️ Added
    senderSockets.forEach((sid) => io.to(sid).emit(events.NEW_MESSAGE, msgObj));
  } catch (err) {
    logger.error('socket:message', 'send_message handler failed', err);
    socket.emit(events.ERROR, { message: 'Internal server error' });
  }
});

  // old send_message
  // socket.on(events.SEND_MESSAGE, async ({ senderId, receiverId, message }) => {
  //   try {
  //     if (!senderId || !receiverId || !message) {
  //       socket.emit(events.ERROR, { message: 'senderId, receiverId and message required' });
  //       return;
  //     }

  //     logger.log('socket:message', 'send_message received', { senderId, receiverId, message });

  //     // Check block relations
  //     const blocks = await userService.isBlockedBetween(senderId, receiverId);
  //     if (!blocks.success) {
  //       socket.emit(events.ERROR, { message: 'Failed to check block status' });
  //       return;
  //     }

  //     // If either blocked the other -> do not deliver, but still save with status 'sent' (silent single tick)
  //     if (blocks.aBlockedB || blocks.bBlockedA) {
  //       // create message but don't forward to receiver
  //       const saved = await chatService.createMessage({ senderId, receiverId, message });
  //       if (saved.success) {
  //         socket.emit(events.NEW_MESSAGE, saved.message); // show own message
  //         // mark status stays 'sent'
  //       } else {
  //         socket.emit(events.ERROR, { message: 'Failed to save message' });
  //       }
  //       return;
  //     }

  //     // Normal flow: save message then deliver if receiver online
  //     const saved = await chatService.createMessage({ senderId, receiverId, message });
  //     if (!saved.success) {
  //       socket.emit(events.ERROR, { message: saved.error || 'Failed to save message' });
  //       return;
  //     }

  //     const msgObj = saved.message.toJSON ? saved.message.toJSON() : saved.message;

  //     const recvSockets = socketState.getSockets(String(receiverId));
  //     if (recvSockets && recvSockets.length > 0) {
  //       // update DB status -> delivered
  //       await chatService.updateMessageStatus(msgObj.id, 'delivered');
  //       msgObj.status = 'delivered';

  //       // Emit to receiver sockets
  //       recvSockets.forEach((sid) => io.to(sid).emit(events.NEW_MESSAGE, msgObj));

  //       // Emit status back to sender sockets (all)
  //       const senderSockets = socketState.getSockets(String(senderId));
  //       senderSockets.forEach((sid) =>
  //         io.to(sid).emit(events.MESSAGE_STATUS_UPDATED, { messageId: msgObj.id, status: 'delivered' })
  //       );
  //     } else {
  //       // receiver offline -> keep 'sent'
  //     }

  //     // Emit the new message to the sender (so they can render optimistic)
  //     const senderSockets = socketState.getSockets(String(senderId));
  //     senderSockets.forEach((sid) => io.to(sid).emit(events.NEW_MESSAGE, msgObj));
  //   } catch (err) {
  //     logger.error('socket:message', 'send_message handler failed', err);
  //     socket.emit(events.ERROR, { message: 'Internal server error' });
  //   }
  // });


  // delete_message
  socket.on(events.DELETE_MESSAGE, async ({ messageId, senderId, receiverId }) => {
    try {
      logger.log('socket:message', 'delete_message received', { messageId, senderId, receiverId });

      const res = await chatService.deleteMessageForEveryone(messageId, senderId);
      if (!res.success) {
        socket.emit(events.ERROR, { message: res.error || 'Delete failed' });
        return;
      }

      // notify both sides
      const recvSockets = socketState.getSockets(String(receiverId));
      const senderSockets = socketState.getSockets(String(senderId));

      recvSockets.forEach((sid) => io.to(sid).emit(events.MESSAGE_DELETED, { messageId }));
      senderSockets.forEach((sid) => io.to(sid).emit(events.MESSAGE_DELETED, { messageId }));
    } catch (err) {
      logger.error('socket:message', 'delete_message handler failed', err);
      socket.emit(events.ERROR, { message: 'Internal server error' });
    }
  });


  // clear_chat
  socket.on(events.CLEAR_CHAT, async ({ senderId, receiverId }) => {
    try {
      logger.log('socket:message', 'clear_chat', { senderId, receiverId });
      const res = await chatService.clearChatForUser(senderId, receiverId);
      if (!res.success) {
        socket.emit(events.CHAT_CLEARED, { success: false });
        return;
      }
      socket.emit(events.CHAT_CLEARED, { success: true });
    } catch (err) {
      logger.error('socket:message', 'clear_chat failed', err);
      socket.emit(events.CHAT_CLEARED, { success: false });
    }
  });

  // fetch_messages
  socket.on(events.FETCH_MESSAGES, async ({ senderId, receiverId }) => {
    try {
      logger.log('socket:message', 'fetch_messages', { senderId, receiverId });
      const res = await chatService.fetchMessagesForUser(senderId, receiverId);
      if (!res.success) {
        socket.emit(events.CHAT_MESSAGES, { success: false, message: res.error || 'Failed to fetch' });
        return;
      }
      socket.emit(events.CHAT_MESSAGES, { success: true, messages: res.messages });
    } catch (err) {
      logger.error('socket:message', 'fetch_messages failed', err);
      socket.emit(events.CHAT_MESSAGES, { success: false, message: 'Internal server error' });
    }
  });
};

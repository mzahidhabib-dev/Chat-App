// sockets/handlers/connection.handler.js
const events = require('../../utils/events');
const logger = require('../../utils/logger');
const userService = require('../../services/user.service');

module.exports = function connectionHandler(io, socket, socketState) {
  // register_user event: adds socket id to state and notifies others if not blocked
  socket.on(events.REGISTER_USER, async (userId) => {
    try {
      if (!userId) return;
      const uid = String(userId);
      logger.log('socket:connection', 'register_user', { socketId: socket.id, userId: uid });
      socket.userId = uid;
      socketState.addSocket(uid, socket.id);

      // notify other online users who are not blocked
      // build list of other users and check block relations (expensive but okay for small scale)
      const allOnline = Array.from(socketState.onlineUsers.keys()).filter((k) => k !== uid);

      // Determine block relationship for each other user
      // We'll rely on userService.getBlockedUserIds to fetch who this user has blocked
      const myBlocksRes = await userService.getBlockedUserIds(uid);
      const myBlocks = myBlocksRes.success ? myBlocksRes.blockedIds.map(String) : [];

      for (const otherId of allOnline) {
        // check if other has blocked me (we'll query quickly)
        const blockRes = await userService.isBlockedBetween(otherId, uid);
        const otherBlockedMe = blockRes.success ? blockRes.bBlockedA : false; // other blocked uid?
        const iBlockedOther = myBlocks.includes(otherId);

        if (!otherBlockedMe && !iBlockedOther) {
          const sockets = socketState.getSockets(otherId);
          sockets.forEach((sid) => {
            io.to(sid).emit(events.USER_ONLINE, parseInt(uid));
          });
        }
      }

      // Also inform this socket about who is online (filter blocked ones)
      for (const otherId of allOnline) {
        const blockRes = await userService.isBlockedBetween(uid, otherId);
        const theyBlockedMe = blockRes.success ? blockRes.bBlockedA : false;
        const iBlockedThem = blockRes.success ? blockRes.aBlockedB : false;
        if (!theyBlockedMe && !iBlockedThem) {
          const sockets = socketState.getSockets(otherId);
          if (sockets.length) socket.emit(events.USER_ONLINE, parseInt(otherId));
        }
      }
    } catch (err) {
      logger.error('socket:connection', 'register_user handler failed', err);
    }
  });

  socket.on('disconnect', async () => {
    try {
      const uid = socket.userId;
      logger.log('socket:connection', 'disconnect', { socketId: socket.id, userId: uid });
      if (uid) {
        socketState.removeSocket(uid, socket.id);

        // update lastSeen in DB
        try {
          await userService.updateLastSeen(uid);
        } catch (e) {
          logger.warn('socket:connection', 'updateLastSeen failed', e.message);
        }

        // notify others who are not blocking this user
        // simple broadcast to all other sockets excluding blocked ones
        const allOnline = Array.from(socketState.onlineUsers.keys());
        for (const otherId of allOnline) {
          try {
            const blockRes = await userService.isBlockedBetween(otherId, uid);
            const otherBlockedMe = blockRes.success ? blockRes.bBlockedA : false;
            if (!otherBlockedMe) {
              const sockets = socketState.getSockets(otherId);
              sockets.forEach((sid) => {
                io.to(sid).emit(events.USER_OFFLINE, parseInt(uid));
              });
            }
          } catch (e) {
            logger.warn('socket:connection', 'error notifying offline', e.message);
          }
        }
      }
    } catch (err) {
      logger.error('socket:connection', 'disconnect handler failed', err);
    }
  });
};

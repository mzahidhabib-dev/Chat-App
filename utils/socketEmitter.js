// utils/socketEmitter.js
const logger = require('./logger');

function emitToSockets(io, socketIds, event, payload, prefix = 'socket:event') {
  if (!socketIds || !socketIds.length) return;
  socketIds.forEach((sid) => {
    io.to(sid).emit(event, payload);
    logger.log(prefix, `emitted ${event} to socket ${sid}`, payload);
  });
}

module.exports = { emitToSockets };

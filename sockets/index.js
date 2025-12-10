// sockets/index.js
const logger = require('../utils/logger');
const socketState = require('./socketState');
const connectionHandler = require('./handlers/connection.handler');
const typingHandler = require('./handlers/typing.handler');
const blockHandler = require('./handlers/block.handler');
const messageHandler = require('./handlers/message.handler');
const messageStatusHandler = require('./handlers/messageStatus.handler');
const userInfoHandler = require('./handlers/userInfo.handler');

module.exports = function attachSockets(io) {
  if (!io) {
    logger.warn('sockets:index', 'attachSockets called without io');
    return;
  }
  logger.log('sockets:index', 'attaching socket handlers');

  io.on('connection', (socket) => {
    logger.log('sockets:index', 'client connected', { socketId: socket.id });

    // attach handlers with injected io, socket, and shared socketState
    connectionHandler(io, socket, socketState);
    typingHandler(io, socket, socketState);
    blockHandler(io, socket, socketState);
    messageHandler(io, socket, socketState);
    messageStatusHandler(io, socket, socketState);
    userInfoHandler(io, socket, socketState); // << add this

    // you can add more handlers here
  });
};

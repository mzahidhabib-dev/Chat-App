// sockets/index.js
const jwt = require('jsonwebtoken');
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
    logger.warn('⚠️ sockets:index', 'attachSockets called without io');
    return;
  }
  logger.log('sockets:index', 'attaching socket handlers');

// 🔐 Socket authentication middleware
io.use((socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.cookie
        ?.split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith("token="))
        ?.split("=")[1];

    if (!token) {
      return next(new Error('Unauthorized: No token'));
    }

    // verify JWT
    const verifyOptions = {};
    if (process.env.JWT_ISSUER) verifyOptions.issuer = process.env.JWT_ISSUER;
    if (process.env.JWT_AUDIENCE) verifyOptions.audience = process.env.JWT_AUDIENCE;

    const decoded = jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET, verifyOptions);

    // attach user to socket (SOURCE OF TRUTH)
    socket.userId = String(decoded.id);

    next();
  } catch (err) {
    return next(new Error('Unauthorized: Invalid token'));
  }
});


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

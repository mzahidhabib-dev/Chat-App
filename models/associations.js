// models/associations.js
// Central place to wire model relationships.
// Keep this lightweight to avoid side effects at startup.

const User = require('./User');
const Chat = require('./Chat');
const BlockedUser = require('./BlockedUser');

// Chat <-> User
User.hasMany(Chat, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Chat, { foreignKey: 'receiverId', as: 'receivedMessages' });
Chat.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Chat.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

// BlockedUser <-> User
User.hasMany(BlockedUser, { foreignKey: 'blockerId', as: 'blockedUsers' });
User.hasMany(BlockedUser, { foreignKey: 'blockedId', as: 'blockedBy' });
BlockedUser.belongsTo(User, { foreignKey: 'blockerId', as: 'blocker' });
BlockedUser.belongsTo(User, { foreignKey: 'blockedId', as: 'blocked' });

module.exports = {
  User,
  Chat,
  BlockedUser,
};

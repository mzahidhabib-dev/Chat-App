// models/associations.js
// Central place to wire model relationships.
// Keep this lightweight to avoid side effects at startup.

const User = require('./User');
const Chat = require('./Chat');
const BlockedUser = require('./BlockedUser');
const Conversation = require("./Conversation");
const ConversationParticipant = require("./ConversationParticipant");
const Message = require("./Message");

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

// Conversation / participants / messages
Conversation.hasMany(Message, { foreignKey: "conversationId" });
Message.belongsTo(Conversation, { foreignKey: "conversationId" });

Conversation.hasMany(ConversationParticipant, { foreignKey: "conversationId" });
ConversationParticipant.belongsTo(Conversation, { foreignKey: "conversationId" });

User.hasMany(ConversationParticipant, { foreignKey: "userId" });
ConversationParticipant.belongsTo(User, { foreignKey: "userId" });

User.hasMany(Message, { foreignKey: "senderId", as: "messagesSent" });
Message.belongsTo(User, { foreignKey: "senderId", as: "sender" });

module.exports = {
  User,
  Chat,
  BlockedUser,
  Conversation,
  ConversationParticipant,
  Message,
};

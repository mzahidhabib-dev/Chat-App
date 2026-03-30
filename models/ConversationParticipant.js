const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ConversationParticipant = sequelize.define(
  "ConversationParticipant",
  {
    conversationId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      field: 'conversation_id'
    },
    userId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      field: 'user_id'
    },
    role: {
      type: DataTypes.ENUM("member", "admin"),
      defaultValue: "member",
    },
    lastReadMessageId: {
      type: DataTypes.BIGINT,
      field: 'last_read_message_id' // <--- ADD THIS FIX
    },
    isMuted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: 'is_muted' // <--- ADD THIS TOO (Recommended)
    },
    clearedAt:{
      type: DataTypes.DATE,
      allowNull: true,
      field: 'cleared_at' // <--- ADD THIS TOO (Recommended)
    }
  },
  {
    tableName: "conversation_participants",
    timestamps: false,
    underscored: true, // This maps createdAt and updatedAt to created_at and updated_at
  },
);

module.exports = ConversationParticipant;
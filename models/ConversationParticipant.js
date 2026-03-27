const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const ConversationParticipant = sequelize.define(
  "ConversationParticipant",
  {
    userId: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("member", "admin"),
      defaultValue: "member",
    },
    lastReadMessageId: DataTypes.BIGINT,
    isMuted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    tableName: "conversation_participants",
    timestamps: true,
  },
);

module.exports = ConversationParticipant;

const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Conversation = sequelize.define(
  "Conversation",
  {
    type: {
      type: DataTypes.ENUM("private", "group"),
      defaultValue: "private",
    },
    lastMessageId: {
      type: DataTypes.BIGINT,
      field: 'last_message_id' // <--- Correctly nested inside an object
    },
    lastMessageText: {
      type: DataTypes.TEXT,
      field: 'last_message_text' // <--- Correctly nested inside an object
    },
    lastMessageAt: {
      type: DataTypes.DATE,
      field: 'last_message_at' // <--- Correctly nested inside an object
    }
  },
  {
    tableName: "conversations",
    timestamps: true,
    underscored: true, // This automatically handles snake_case for createdAt/updatedAt
  },
);

module.exports = Conversation;
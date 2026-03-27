const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Conversation = sequelize.define(
  "Conversation",
  {
    type: {
      type: DataTypes.ENUM("private", "group"),
      defaultValue: "private",
    },
    lastMessageId: DataTypes.BIGINT,
    lastMessageText: DataTypes.TEXT,
    lastMessageAt: DataTypes.DATE,
  },
  {
    tableName: "conversations",
    timestamps: true,
  },
);

module.exports = Conversation;

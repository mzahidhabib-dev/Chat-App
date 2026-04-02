const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Message = sequelize.define(
  "Message",
  {
    conversationId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'conversation_id' 
  },
    senderId: {
      type: DataTypes.BIGINT,
      allowNull: false,
      field: "sender_id",
    },
    message: DataTypes.TEXT,
    status: {
      type: DataTypes.ENUM("sent", "delivered"),
      defaultValue: "sent",
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM("text", "image", "file"),
      defaultValue: "text",
    },
    isEdited: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: "is_edited",
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: "is_deleted",
    },
    deletedFor: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      field: "deleted_for",
    },
  },
  {
    tableName: "messages",
    timestamps: true,
    underscored: true, // This automatically handles snake_case for createdAt/updatedAt
  },
);

module.exports = Message;

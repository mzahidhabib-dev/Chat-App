const { Model, DataTypes } = require("sequelize");
const sequelize = require("../config/database"); // DB connection

class Chat extends Model {}

Chat.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    message: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    type: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 0,
    },

    receiverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    
    status: {
      type: DataTypes.ENUM("sent", "delivered", "seen"),
      defaultValue: "sent",
      allowNull: false,
    },

    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    clearedBy: {
      type: DataTypes.JSON, // or ARRAY if using Postgres
      defaultValue: [],
    },

    
  },
  {
    sequelize,
    // modelName: "Chat",
    tableName: "chats",
    timestamps: true,
    paranoid: true, // Enables soft deletes
  }
);

module.exports = Chat;

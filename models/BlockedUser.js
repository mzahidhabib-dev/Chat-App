const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class BlockedUser extends Model {}

BlockedUser.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    blockerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    blockedId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'BlockedUser',
    tableName: 'blocked_users',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['blockerId', 'blockedId'],
      },
    ],
  }
);

module.exports = BlockedUser;

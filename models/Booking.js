const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/db'); // Import your Sequelize instance
// const User = require('./User'); // Import the User model

class Booking extends Model {
    static associate(models) {
        Booking.belongsTo(models.User, { foreignKey: 'uid', as: 'user' });  // Booking user
        Booking.belongsTo(models.User, { foreignKey: 'starId', as: 'star' }); // Booked star
    }    
}

Booking.init({
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
    starId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    uid: {
        type: DataTypes.STRING,
        allowNull: false
    },
    details: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    type: {
        type: DataTypes.STRING,
        allowNull: true
    },
    paymentStatus: {
        type: DataTypes.STRING,
        allowNull: true,
        enum: ['paid', 'unpaid', 'refund'],
    },
    readStatus: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'unseen'
    },
    status: {
        type: DataTypes.STRING,
        allowNull: true,
        enum: ['pending', 'cancel', 'accepted',
           'rejected', 'delivered','completed'],
        defaultValue: 'pending'
    },
    amount: {
        type: DataTypes.FLOAT,
        allowNull: true
    },
    duration: {
        type: DataTypes.STRING,
        allowNull: true
    },
    deliveryFile: {
        type: DataTypes.STRING,
        allowNull: true
    },
    canceledReason: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    rejectionReason: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    deliveredDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    requestedDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    activeDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    rejectedDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    canceledDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    refundDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    aprovedDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    feedbackDate: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
     sequelize,
    modelName: 'Booking',
    tableName: 'bookings',
    paranoid: true,
    timestamps: true
});

// Define association after exporting the model
// Booking.belongsTo(require('./User'), { foreignKey: 'uid', as: 'user' });
// Booking.belongsTo(User, {
//     foreignKey: 'uid',
//     targetKey: 'id',
//     as: 'user'
// });

module.exports = Booking;
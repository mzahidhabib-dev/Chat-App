const { DataTypes } = require('sequelize');
const sequelize = require('../config/database'); // Sequelize instance
// const Review = require('./reviews'); // Ensure review is correctly imported

// Define the User model
const User = sequelize.define('User', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
    },
    phone: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    status: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    authToken: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    dp: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: true,
    },

    //new added AGE
    age: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },

    gender: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    // majorCategory: {
    //     type: DataTypes.STRING,
    //     allowNull: true,
    // },
    // otherCategory: {
    //     type: DataTypes.STRING,
    //     allowNull: true,
    // },
    cityName: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    countryName: {
        type: DataTypes.STRING,
        allowNull: true,
    },
   
    
    userType: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'user',
    },
    dob: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    email: {
        type: DataTypes.STRING,
        allowNull: true,
    },
     //new added address
    address: {
            type: DataTypes.STRING,
            allowNull: true,
        },

    state: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    catId: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    audioCallPrice: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    videoCallPrice: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    videoPrice: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    audioPrice: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    password: {
        type: DataTypes.STRING,
        allowNull: true,
    },

     //new added AGE
    language: {
        type: DataTypes.STRING,
        allowNull: true,
    },

    about: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    userId: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    keyword: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    token: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    token_expiry: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    lastSeen: {
      type: DataTypes.DATE, // or ARRAY if using Postgres
      allowNull: true,
    },
}, {
    timestamps: true,
    paranoid: true, // Enables soft delete
    tableName: 'users', // Explicit table name
});



module.exports = User;
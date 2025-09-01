const { Sequelize } = require('sequelize');
require('dotenv').config();

// Create a new instance of Sequelize using environment variables
const sequelize = new Sequelize(
    process.env.DB_NAME, 
    process.env.DB_USERNAME,
    process.env.DB_PASSWORD, {
        host: process.env.DB_HOST,
        dialect: process.env.DB_DIALECT || 'mysql',
        port: parseInt(process.env.DB_PORT) || 3306,
        logging: false,
        pool: {
            max: 10,
            min: 0,
            acquire: 30000,
            idle: 10000,
        }
    }
);


// Test the connection to the database
sequelize.authenticate()
    .then(() => {
        console.log('Sequelize connected successfully.');
    })
    .catch(err => {
        console.error('Failed to connect to Sequelize:', err);
        process.exit(1); // Exit the process with an error code
    });

// Export the Sequelize instance for use in other modules
module.exports = sequelize;
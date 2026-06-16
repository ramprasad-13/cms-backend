const mongoose = require('mongoose');

const connectMasterDB = async () => {
    try {
        if (!process.env.MASTER_MONGODB_URI) {
            throw new Error('FATAL: MASTER_MONGODB_URI is not defined in .env');
        }

        const conn = await mongoose.connect(process.env.MASTER_MONGODB_URI);
        console.log(`[System] Connected to Master Database: ${conn.connection.host}`);
    } catch (error) {
        console.error(`[System Error] Master Database connection failed:`, error);
        process.exit(1); // Stop the server if the master DB is down
    }
};

module.exports = connectMasterDB;
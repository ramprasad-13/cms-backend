// seedAdmin.js
require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('./src/models/Admin');

const seed = async () => {
    await mongoose.connect(process.env.MASTER_MONGODB_URI);
    
    const newAdmin = new Admin({
        email: 'test@client.com',
        password: 'securepassword123',
        databaseName: 'site_alpha_db', // This DB will be auto-created in Atlas when they add their first post
        clientName: 'Alpha Corp'
    });

    await newAdmin.save();
    console.log('Admin created successfully!');
    process.exit();
};

seed();
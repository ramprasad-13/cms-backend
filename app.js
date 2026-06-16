require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');

// Import Configurations & Middleware
const connectMasterDB = require('./config/masterDb');
const corsOptions = require('./config/corsOptions');
const tenantMiddleware = require('./middleware/tenantMiddleware');
const errorHandler = require('./middleware/errorHandler');

// Import Utilities & Models
const { closeAllConnections } = require('./utils/tenantDbManager');
const getPostModel = require('./models/Post');
const Admin = require('./models/Admin'); // The Master DB User Model

const app = express();

// ==========================================
// PRODUCTION MIDDLEWARE
// ==========================================
app.use(helmet()); 
app.use(cors(corsOptions)); 
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ==========================================
// ROUTES
// ==========================================

// Health Check Route
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// ==========================================
// REAL PRODUCTION AUTHENTICATION
// ==========================================
app.post('/api/auth/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Email and password are required' });
        }

        // 1. Find the admin in the Master Database
        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        // 2. Verify the password using bcrypt
        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        // 3. Generate the JWT containing the client's assigned database name
        if (!process.env.JWT_SECRET) {
            throw new Error('Server configuration error: Missing JWT Secret');
        }

        const payload = { 
            userId: admin._id, 
            databaseName: admin.databaseName,
            clientName: admin.clientName 
        };

        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });
        
        res.json({ 
            success: true, 
            token,
            user: {
                email: admin.email,
                clientName: admin.clientName
            }
        });
    } catch (error) {
        next(error);
    }
});

// ==========================================
// PROTECTED ROUTES: Client Specific Data
// ==========================================

app.post('/api/posts', tenantMiddleware, async (req, res, next) => {
    try {
        const Post = getPostModel(req.tenantDb);
        const newPost = new Post({
            title: req.body.title,
            content: req.body.content,
            author: req.body.author
        });
        await newPost.save();
        res.status(201).json({ success: true, data: newPost });
    } catch (error) {
        next(error); 
    }
});

app.get('/api/posts', tenantMiddleware, async (req, res, next) => {
    try {
        const Post = getPostModel(req.tenantDb);
        const posts = await Post.find().sort({ createdAt: -1 });
        res.json({ success: true, count: posts.length, data: posts });
    } catch (error) {
        next(error);
    }
});

// ==========================================
// FALLBACKS & ERROR HANDLING
// ==========================================

app.use('*', (req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint not found' });
});

app.use(errorHandler);

// ==========================================
// SERVER INITIALIZATION & GRACEFUL SHUTDOWN
// ==========================================

const PORT = process.env.PORT || 5000;
let server;

// Connect to Master DB FIRST, then start the server
connectMasterDB().then(() => {
    server = app.listen(PORT, () => {
        console.log(`🚀 Production Server running on port ${PORT}`);
    });
});

const shutdown = async () => {
    console.log('\n[System] SIGINT/SIGTERM received. Shutting down gracefully...');
    
    if (server) {
        server.close(async () => {
            console.log('[System] HTTP server closed.');
            try {
                await closeAllConnections();
                // Also close the Master DB connection
                await mongoose.connection.close(); 
                console.log('[System] All MongoDB connections closed securely.');
                process.exit(0);
            } catch (err) {
                console.error('[System Error] Failed to close MongoDB connections:', err);
                process.exit(1);
            }
        });
    }

    setTimeout(() => {
        console.error('[System] Could not close connections in time, forcefully shutting down');
        process.exit(1);
    }, 10000);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
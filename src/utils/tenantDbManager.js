const mongoose = require('mongoose');

// This object acts as our in-memory cache for open database connections.
// It prevents us from opening a new connection on every single HTTP request.
const connectionCache = {};

/**
 * Retrieves an existing MongoDB connection from the cache, 
 * or establishes a new one if it doesn't exist.
 * * @param {string} tenantDbName - The specific database name for the client (e.g., 'site_alpha_db')
 * @returns {mongoose.Connection} - The Mongoose connection object
 */
const getTenantConnection = async (tenantDbName) => {
    // 1. Return the cached connection if it already exists and is ready
    if (connectionCache[tenantDbName] && connectionCache[tenantDbName].readyState === 1) {
        return connectionCache[tenantDbName];
    }

    // 2. Construct the specific URI for this tenant
    // Make sure your .env has: MONGODB_URI_BASE=mongodb+srv://<user>:<password>@<cluster>.mongodb.net
    const baseUri = process.env.MONGODB_URI_BASE;
    
    if (!baseUri) {
        throw new Error('FATAL: MONGODB_URI_BASE is missing from environment variables.');
    }

    const tenantUri = `${baseUri}/${tenantDbName}?retryWrites=true&w=majority`;

    try {
        // 3. Create a new connection
        // We use createConnection instead of mongoose.connect because we need MULTIPLE open connections
        const connection = await mongoose.createConnection(tenantUri, {
            maxPoolSize: 10, // Limit concurrent connections per tenant to conserve memory
            serverSelectionTimeoutMS: 5000,
        }).asPromise();

        // 4. Cache the connection for future requests
        connectionCache[tenantDbName] = connection;
        console.log(`[Database Manager] Successfully connected to tenant: ${tenantDbName}`);
        
        return connection;

    } catch (error) {
        console.error(`[Database Error] Failed connecting to tenant: ${tenantDbName}`, error);
        throw new Error('Database connection failed');
    }
};

/**
 * Optional utility to gracefully close connections (useful for testing or server shutdown)
 */
const closeAllConnections = async () => {
    for (const dbName in connectionCache) {
        await connectionCache[dbName].close();
        delete connectionCache[dbName];
        console.log(`[Database Manager] Closed connection for: ${dbName}`);
    }
};

module.exports = { 
    getTenantConnection,
    closeAllConnections
};
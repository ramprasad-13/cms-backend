const jwt = require('jsonwebtoken');
const { getTenantConnection } = require('../utils/tenantDbManager');

const tenantMiddleware = async (req, res, next) => {
    try {
        // 1. Get the token from the header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Missing or invalid authorization header' });
        }

        const token = authHeader.split(' ')[1];

        // 2. Verify the token 
        // (Ensure JWT_SECRET is in your .env file)
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 3. Extract the database name assigned to this user from the token payload
        const tenantDbName = decoded.databaseName;
        if (!tenantDbName) {
            return res.status(403).json({ error: 'Token does not contain a tenant database name' });
        }

        // 4. Get the cached connection for this specific client's database
        const tenantConnection = await getTenantConnection(tenantDbName);

        // 5. Attach the connection to the request object so your route controllers can use it
        req.tenantDb = tenantConnection;

        next();
    } catch (error) {
        console.error('[Tenant Middleware Error]', error.message);
        return res.status(401).json({ error: 'Authentication failed or token expired' });
    }
};

module.exports = tenantMiddleware;
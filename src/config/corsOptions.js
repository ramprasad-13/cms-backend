// In a real production app, you might query your Master DB to get this list dynamically,
// but for high performance, caching known domains in memory or an env variable is safer.
const allowedOrigins = [
    'https://admin.yourdomain.com',    // Your Universal Dashboard
    'https://site-alpha.com',          // Client A
    'https://site-beta.com',           // Client B
    'http://localhost:3000'            // Local Next.js testing
];

const corsOptions = {
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);

        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('CORS policy violation: Origin not allowed'));
        }
    },
    optionsSuccessStatus: 200,
    credentials: true // Required if you ever use secure cookies instead of pure JWTs
};

module.exports = corsOptions;
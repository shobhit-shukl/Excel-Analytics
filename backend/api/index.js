// Vercel serverless entrypoint.
// Every request is rewritten to this function (see vercel.json). We ensure a
// (cached) MongoDB connection is established, then hand the request to the
// existing Express app, which does all the routing under /api/*.
const app = require('../src/app');
const connectDB = require('../src/config/db');

let connectionPromise;

module.exports = async (req, res) => {
  try {
    connectionPromise = connectionPromise || connectDB();
    await connectionPromise;
  } catch (err) {
    // Reset so a later invocation can retry a cold connection.
    connectionPromise = undefined;
    console.error('DB connection failed:', err.message);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, message: 'Database connection failed' }));
    return;
  }
  return app(req, res);
};

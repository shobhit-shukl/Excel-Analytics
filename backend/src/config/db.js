const mongoose = require('mongoose');

/**
 * Connect to MongoDB with a cached connection.
 *
 * On serverless platforms (e.g. Vercel) the module is reused across warm
 * invocations, so we cache the connection promise on `global` to avoid opening
 * a new pool on every request. Unlike a long-running server we do NOT call
 * process.exit on failure — we reject so the caller can return a 5xx and let a
 * later invocation retry.
 */
let cached = global._mongooseCache;
if (!cached) {
  cached = global._mongooseCache = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/excel_analytics';
    cached.promise = mongoose
      .connect(uri, { bufferCommands: false })
      .then((m) => {
        console.log(`✅ MongoDB connected: ${m.connection.host}`);
        return m;
      })
      .catch((err) => {
        // Clear the promise so the next call can retry a fresh connection.
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;

const mongoose = require('mongoose');

/**
 * Connect to MongoDB. Exits the process on failure so the container
 * restarts instead of serving requests without a database.
 */
async function connectDB() {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/excel_analytics';
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;

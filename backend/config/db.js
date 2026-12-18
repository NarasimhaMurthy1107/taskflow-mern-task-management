const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * In development mode, setting MONGO_URI=local launches a persistent local MongoDB
 * instance stored in backend/.local-db so the app works offline without Atlas.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not defined.');
  }

  if (mongoUri === 'local' && process.env.NODE_ENV !== 'production') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.local-db');
    fs.mkdirSync(dbPath, { recursive: true });

    const localServer = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });

    const localUri = localServer.getUri();
    const conn = await mongoose.connect(localUri);
    console.log(`Local MongoDB connected: ${conn.connection.host} (data stored in backend/.local-db)`);
    return conn;
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;

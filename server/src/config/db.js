import mongoose from 'mongoose';

let connectionPromise = null;
let lastDbError = null;

export function getLastDbError() {
  return lastDbError;
}

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    lastDbError = null;
    return;
  }

  if (connectionPromise) {
    await connectionPromise;
    return;
  }

  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    lastDbError = 'MONGO_URI environment variable is missing or empty.';
    console.warn(
      'MONGO_URI is empty. Skipping MongoDB connection and continuing.'
    );
    return;
  }

  connectionPromise = (async () => {
    const isServerless = Boolean(process.env.VERCEL);
    const maxAttempts = isServerless ? 1 : 2;
    const timeoutMs = isServerless ? 5000 : 8000;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await mongoose.connect(mongoUri, {
          serverSelectionTimeoutMS: timeoutMs,
        });
        lastDbError = null;
        console.log('MongoDB connected');
        return;
      } catch (error) {
        lastDbError = error.message || 'Unknown MongoDB connection error';
        console.error(
          `MongoDB connection failed (attempt ${attempt}/${maxAttempts}): ${lastDbError}`
        );
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    }
  })();

  try {
    await connectionPromise;
  } finally {
    connectionPromise = null;
  }
};

export default connectDB;

import mongoose from 'mongoose';

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    console.warn(
      'MONGO_URI is empty. Skipping MongoDB connection and continuing.'
    );
    return;
  }

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log('MongoDB connected');
      return;
    } catch (error) {
      console.error(
        `MongoDB connection failed (attempt ${attempt}/${maxAttempts}): ${error.message}`
      );
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }
};

export default connectDB;

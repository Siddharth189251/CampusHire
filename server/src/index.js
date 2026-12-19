import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import connectDB, { getLastDbError } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import jobRoutes from './routes/job.routes.js';
import scanRoutes from './routes/scan.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import adminRoutes from './routes/admin.routes.js';

dotenv.config({ path: new URL('../.env', import.meta.url), override: true });

const app = express();
const clientUrl =
  process.env.CLIENT_URL?.trim() ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');

if (!clientUrl) {
  console.warn(
    'CLIENT_URL is empty. Browser requests from the client will be blocked by CORS.'
  );
}

if (!process.env.JWT_SECRET?.trim()) {
  console.warn(
    'JWT_SECRET is empty. Authentication endpoints will return 500 until configured.'
  );
}

app.use(
  cors({
    origin: clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.get('/api/health', async (req, res) => {
  if (req.query.db === '1' && mongoose.connection.readyState !== 1) {
    await connectDB();
  }
  res.status(200).json({
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
    dbError: mongoose.connection.readyState === 1 ? null : getLastDbError(),
    timestamp: new Date().toISOString(),
  });
});

app.use(async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    await connectDB();
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode <= 599
      ? err.statusCode
      : 500;

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  server.on('error', (error) => {
    console.error(`Server failed to start: ${error.message}`);
    process.exit(1);
  });
};

if (!process.env.VERCEL) {
  startServer().catch((error) => {
    console.error(`Server failed to start: ${error.message}`);
    process.exit(1);
  });
}

export default app;

/**
 * Express server entry point.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const meetingsRouter = require('./routes/meetings');
const { errorHandler } = require('./middleware/errorHandler');
const { closeDb } = require('./services/db');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL,        // e.g. https://meetingmind.vercel.app
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return cb(null, true);
    if (allowedOrigins.some(o => origin === o || origin.endsWith('.vercel.app'))) {
      return cb(null, true);
    }
    cb(new Error('Not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api', meetingsRouter);

// Error handler (must be last)
app.use(errorHandler);

// Start server
const server = app.listen(PORT, () => {
  console.log(`\n  ✦ Meeting Intelligence API running on http://localhost:${PORT}`);
  console.log(`  ✦ Demo mode: ${process.env.DEMO_MODE === 'true' ? 'ON (no API key needed)' : 'OFF'}`);
  console.log(`  ✦ Model: ${process.env.OPENAI_MODEL || 'gpt-4o'}\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down...');
  closeDb();
  server.close(() => process.exit(0));
});

process.on('SIGTERM', () => {
  closeDb();
  server.close(() => process.exit(0));
});

module.exports = app;

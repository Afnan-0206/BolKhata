import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { db } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import customersRouter from './routes/customers.js';
import ledgerRouter from './routes/ledger.js';
import transactionsRouter from './routes/transactions.js';
import voiceRouter from './routes/voice.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// CORS configuration for local Vite development and previews
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Lightweight request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toLocaleTimeString('en-IN')}] ${req.method} ${req.url}`);
  next();
});

// Ensure database is populated on boot if customer table is empty
const custCountRow = db.prepare('SELECT COUNT(*) as count FROM customers').get() as { count: number };
if (custCountRow.count === 0 && process.env.DEMO_SEED === 'true') {
  console.log('⚡ Empty database detected. Auto-seeding initial kirana data...');
  seedDatabase();
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'BolKhata Backend API',
    time: new Date().toISOString(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.startsWith('your_')),
  });
});

// Mount modular API routers
app.use('/api/ledger', ledgerRouter);
app.use('/api/customers', customersRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/voice', voiceRouter);

app.listen(PORT, () => {
  console.log(`🚀 BolKhata backend server running on http://localhost:${PORT}`);
  console.log(`📖 Health check: http://localhost:${PORT}/api/health`);
});

import { Router } from 'express';
import { ledgerService } from '../services/ledgerService.js';

const router = Router();

// GET /api/ledger/summary - Aggregate total dues, count, today's entries
router.get('/summary', (_req, res) => {
  try {
    const summary = ledgerService.getSummary();
    res.json({ ok: true, data: summary });
  } catch (error: any) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// GET /api/ledger/recent - Recent activity feed
router.get('/recent', (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 12;
    const transactions = ledgerService.getRecentTransactions(limit);
    res.json({ ok: true, data: transactions });
  } catch (error: any) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

export default router;

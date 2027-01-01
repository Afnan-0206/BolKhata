import { Router } from 'express';
import { ledgerService, LedgerError } from '../services/ledgerService.js';

const router = Router();

// POST /api/transactions/credit - Record udhaar credit
router.post('/credit', (req, res) => {
  try {
    const { customerId, amount, items, note, source, confirmationId } = req.body;
    if (!customerId) {
      res.status(400).json({ ok: false, error: 'customerId is required' });
      return;
    }

    const result = ledgerService.recordCreditTransaction({
      customerId,
      confirmationId,
      amount,
      items: Array.isArray(items) ? items : undefined,
      note: typeof note === 'string' ? note : undefined,
      source: source === 'voice' ? 'voice' : 'manual',
    });

    res.status(201).json({ ok: true, data: result });
  } catch (error: any) {
    res.status(error instanceof LedgerError ? error.status : 500).json({ ok: false, error: error instanceof LedgerError ? error.message : "Unable to save entry" });
  }
});

// POST /api/transactions/payment - Record payment received
router.post('/payment', (req, res) => {
  try {
    const { customerId, amount, note, source, confirmationId } = req.body;
    if (!customerId) {
      res.status(400).json({ ok: false, error: 'customerId is required' });
      return;
    }

    const result = ledgerService.recordPayment({
      customerId,
      confirmationId,
      amount,
      note: typeof note === 'string' ? note : undefined,
      source: source === 'voice' ? 'voice' : 'manual',
    });

    res.status(201).json({ ok: true, data: result });
  } catch (error: any) {
    res.status(error instanceof LedgerError ? error.status : 500).json({ ok: false, error: error instanceof LedgerError ? error.message : "Unable to save entry" });
  }
});

// POST /api/transactions/:id/undo - Reversible transaction undo
router.post('/:id/undo', (req, res) => {
  try {
    const result = ledgerService.undoTransaction(req.params.id);
    res.json({ ok: true, data: result });
  } catch (error: any) {
    res.status(error instanceof LedgerError ? error.status : 500).json({ ok: false, error: error instanceof LedgerError ? error.message : "Unable to undo entry" });
  }
});

export default router;

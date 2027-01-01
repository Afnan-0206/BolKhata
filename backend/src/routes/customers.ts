import { Router } from 'express';
import { customerService } from '../services/customerService.js';
import { ledgerService, LedgerError } from '../services/ledgerService.js';

const router = Router();

// GET /api/customers - List customers with filtering and sorting
router.get('/', (req, res) => {
  try {
    const { query, sortBy, onlyOwing } = req.query;
    const customers = customerService.listCustomers({
      query: typeof query === 'string' ? query : undefined,
      sortBy: sortBy === 'highest_due' || sortBy === 'recent' || sortBy === 'name' ? sortBy : undefined,
      onlyOwing: onlyOwing === 'true' || onlyOwing === '1',
    });
    res.json({ ok: true, data: customers });
  } catch (error: any) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// GET /api/customers/:id - Get single customer by ID
router.get('/:id', (req, res) => {
  try {
    const customer = customerService.getCustomerById(req.params.id);
    if (!customer) {
      res.status(404).json({ ok: false, error: 'Customer not found' });
      return;
    }
    res.json({ ok: true, data: customer });
  } catch (error: any) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// GET /api/customers/:id/transactions - Get customer transaction ledger
router.get('/:id/transactions', (req, res) => {
  try {
    const transactions = ledgerService.getCustomerTransactions(req.params.id);
    res.json({ ok: true, data: transactions });
  } catch (error: any) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// GET /api/customers/:id/reminder - Get prefilled WhatsApp reminder text & link
router.get('/:id/reminder', (req, res) => {
  try {
    const reminder = ledgerService.generateWhatsAppReminder(req.params.id);
    res.json({ ok: true, data: reminder });
  } catch (error: any) {
    res.status(404).json({ ok: false, error: error.message });
  }
});

// POST /api/customers - Create new customer
router.post('/', (req, res) => {
  try {
    const { name, tag, phone, openingBalance, confirmationId } = req.body;
    if (!name || typeof name !== 'string') {
      res.status(400).json({ ok: false, error: 'Name is required' });
      return;
    }
    if (!phone || typeof phone !== 'string') {
      res.status(400).json({ ok: false, error: 'Phone is required' });
      return;
    }

    const newCustomer = customerService.addCustomer({
      name,
      tag: typeof tag === 'string' ? tag : undefined,
      phone,
      openingBalance,
      confirmationId,
    });
    res.status(201).json({ ok: true, data: newCustomer });
  } catch (error: any) {
    res.status(error instanceof LedgerError ? error.status : 500).json({ ok: false, error: error instanceof LedgerError ? error.message : 'Unable to create customer' });
  }
});

export default router;

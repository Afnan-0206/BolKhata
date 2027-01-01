import { randomUUID } from 'node:crypto';
import { db } from '../db/index.js';
import { Customer, LedgerSummary, LineItem, Transaction } from '../types/index.js';

interface RawTransactionRow {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_label: string | null;
  type: 'credit' | 'payment';
  amount: number;
  items_json: string | null;
  note: string | null;
  timestamp: string;
  display_time: string;
  status: 'confirmed' | 'undone';
  undone_at: string | null;
  source: 'voice' | 'manual';
}

function mapRowToTransaction(row: RawTransactionRow): Transaction {
  let items: LineItem[] | undefined = undefined;
  if (row.items_json) {
    try {
      items = JSON.parse(row.items_json);
    } catch {
      items = undefined;
    }
  }

  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerLabel: row.customer_label || undefined,
    type: row.type,
    amount: row.amount,
    items,
    note: row.note || undefined,
    timestamp: row.timestamp,
    displayTime: row.display_time,
    status: row.status,
    undoneAt: row.undone_at || undefined,
    source: row.source,
  };
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
}

export class LedgerError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

// API/storage remain rupees for existing installations. All balance arithmetic
// converts to bounded integer paise first; no floating-point accumulation.
export function toMinor(value: unknown, positive = false): number {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      !/^-?\d+(?:\.\d{1,2})?$/.test(String(value))) {
    throw new LedgerError(400, 'Amount must have at most two decimal places');
  }
  const [whole, fraction = ''] = String(value).replace(/^-/, '').split('.');
  const amount = (Number(whole) * 100 + Number(fraction.padEnd(2, '0'))) * (String(value).startsWith('-') ? -1 : 1);
  if (!Number.isSafeInteger(amount) || Math.abs(amount) > 1_000_000_000_000 || (positive && amount <= 0)) {
    throw new LedgerError(400, 'Amount is outside the supported range');
  }
  return amount;
}

function storedMinor(value: number): number {
  const cents = Math.round(value * 100);
  if (!Number.isFinite(value) || Math.abs(value * 100 - cents) > 0.0001)
    throw new LedgerError(409, 'Existing balance has unsupported precision; review it before writing');
  return toMinor((cents / 100).toFixed(2));
}

function fromMinor(value: number): number {
  if (!Number.isSafeInteger(value) || Math.abs(value) > 1_000_000_000_000)
    throw new LedgerError(400, 'Balance exceeds supported range');
  return value / 100;
}

interface WriteParams {
  confirmationId: string;
  customerId: string;
  amount: number | string;
  items?: LineItem[];
  note?: string;
  source: 'voice' | 'manual';
}
type LedgerWrite = { transaction: Transaction; customer: Customer };
function getCustomer(id: string): any {
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  if (!row) throw new LedgerError(404, 'Customer not found');
  return row;
}
function resultFor(id: string): LedgerWrite {
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as RawTransactionRow;
  const c = getCustomer(row.customer_id);
  return { transaction: mapRowToTransaction(row), customer: {
    id: c.id, name: c.name, tag: c.tag || undefined, phone: c.phone,
    outstanding: c.outstanding, lastActivity: c.last_activity, lastActivityAt: c.last_activity_at,
  }};
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(
    Object.entries(value).sort(([a],[b]) => a.localeCompare(b)).map(([key,v]) => [key, canonical(v)]));
  return value;
}
function writeTransaction(type: 'credit' | 'payment', params: WriteParams): LedgerWrite {
  if (typeof params.confirmationId !== 'string' || !/^[A-Za-z0-9:_-]{8,128}$/.test(params.confirmationId))
    throw new LedgerError(400, 'A valid confirmationId is required');
  if (typeof params.customerId !== 'string' || !params.customerId.trim())
    throw new LedgerError(400, 'customerId is required');
  const amount = toMinor(params.amount, true);
  const note = params.note || (type === 'payment' ? 'Payment received' : null);
  const items = type === 'credit' && params.items ? canonical(params.items) : null;
  const payload = JSON.stringify({ type, customerId: params.customerId, amount, items, note, source: params.source });
  return db.transaction(() => {
    const previous = db.prepare('SELECT * FROM ledger_confirmations WHERE confirmation_id = ?')
      .get(params.confirmationId) as { payload_json: string; transaction_id: string } | undefined;
    if (previous) {
      if (previous.payload_json !== payload) throw new LedgerError(409, 'Confirmation already used for a different entry');
      return resultFor(previous.transaction_id);
    }
    const customer = getCustomer(params.customerId);
    const balance = fromMinor(storedMinor(customer.outstanding) + (type === 'credit' ? amount : -amount));
    const now = new Date().toISOString();
    const display = formatCurrentTime();
    const id = 'txn_' + randomUUID();
    db.prepare('UPDATE customers SET outstanding = ?, last_activity = ?, last_activity_at = ? WHERE id = ?')
      .run(balance, `Today, ${display}`, now, customer.id);
    db.prepare(`INSERT INTO transactions (id, customer_id, customer_name, customer_label, type, amount,
      items_json, note, timestamp, display_time, status, undone_at, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', NULL, ?)`)
      .run(id, customer.id, customer.name, customer.tag, type, fromMinor(amount),
           items === null ? null : JSON.stringify(items), note, now, display, params.source);
    db.prepare('INSERT INTO ledger_confirmations VALUES (?, ?, ?)').run(params.confirmationId, payload, id);
    return resultFor(id);
  }).immediate();
}

export const ledgerService = {
  getSummary(now = new Date()): LedgerSummary {
    const totalStmt = db.prepare(`
      SELECT 
        COALESCE(SUM(CASE WHEN outstanding > 0 THEN ROUND(outstanding * 100) ELSE 0 END), 0) / 100.0 AS total_outstanding,
        COUNT(CASE WHEN outstanding > 0 THEN 1 END) AS customers_owing_count
      FROM customers
    `);
    const totalRow = totalStmt.get() as { total_outstanding: number; customers_owing_count: number };

    // Today's entry count (confirmed active entries)
    const today = new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
    const countStmt = db.prepare(`
      SELECT COUNT(*) AS today_count 
      FROM transactions 
      WHERE date(timestamp, '+330 minutes') = ? AND status = 'confirmed'
    `);
    const countRow = countStmt.get(today) as { today_count: number };

    return {
      totalOutstanding: totalRow.total_outstanding,
      customersOwingCount: totalRow.customers_owing_count,
      todayEntriesCount: countRow.today_count,
    };
  },

  getRecentTransactions(limit = 12): Transaction[] {
    const stmt = db.prepare(`
      SELECT * FROM transactions 
      ORDER BY timestamp DESC 
      LIMIT ?
    `);
    const rows = stmt.all(limit) as RawTransactionRow[];
    return rows.map(mapRowToTransaction);
  },

  getCustomerTransactions(customerId: string): Transaction[] {
    const stmt = db.prepare(`
      SELECT * FROM transactions 
      WHERE customer_id = ? 
      ORDER BY timestamp DESC
    `);
    const rows = stmt.all(customerId) as RawTransactionRow[];
    return rows.map(mapRowToTransaction);
  },

  getTransactionById(transactionId: string): Transaction | null {
    const stmt = db.prepare('SELECT * FROM transactions WHERE id = ?');
    const row = stmt.get(transactionId) as RawTransactionRow | undefined;
    return row ? mapRowToTransaction(row) : null;
  },

  recordCreditTransaction(params: WriteParams): LedgerWrite {
    return writeTransaction('credit', params);
  },

  recordPayment(params: WriteParams): LedgerWrite {
    return writeTransaction('payment', params);
  },

  undoTransaction(transactionId: string): LedgerWrite {
    return db.transaction(() => {
      const txn = db.prepare('SELECT * FROM transactions WHERE id = ?').get(transactionId) as RawTransactionRow | undefined;
      if (!txn) throw new LedgerError(404, 'Transaction not found');
      const customer = getCustomer(txn.customer_id);
      if (txn.status !== 'undone') {
        const amount = storedMinor(txn.amount);
        const next = storedMinor(customer.outstanding) + (txn.type === 'credit' ? -amount : amount);
        db.prepare("UPDATE transactions SET status = 'undone', undone_at = ? WHERE id = ?")
          .run(new Date().toISOString(), transactionId);
        db.prepare('UPDATE customers SET outstanding = ? WHERE id = ?')
          .run(fromMinor(next), txn.customer_id);
      }
      return resultFor(transactionId);
    }).immediate();
  },

  generateWhatsAppReminder(customerId: string): { message: string; url: string; customer: Customer } {
    const customerStmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    const customerRow = customerStmt.get(customerId) as any;
    if (!customerRow) {
      throw new Error(`Customer not found: ${customerId}`);
    }

    const formattedBalance = customerRow.outstanding.toLocaleString('en-IN');
    const message = `Namaste ${customerRow.name} ji,\nSharma General Store mein aapka udhaar balance ₹${formattedBalance} hai.\nKripya suvidha anusar jama kara dein. Dhanyavaad!`;
    const digits = customerRow.phone.replace(/\D/g, '');
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

    return {
      message,
      url,
      customer: {
        id: customerRow.id,
        name: customerRow.name,
        tag: customerRow.tag || undefined,
        phone: customerRow.phone,
        outstanding: customerRow.outstanding,
        lastActivity: customerRow.last_activity,
        lastActivityAt: customerRow.last_activity_at,
      },
    };
  },
};

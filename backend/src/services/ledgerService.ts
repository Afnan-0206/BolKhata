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
  });
}

export const ledgerService = {
  getSummary(): LedgerSummary {
    const totalStmt = db.prepare(`
      SELECT 
        COALESCE(SUM(CASE WHEN outstanding > 0 THEN outstanding ELSE 0 END), 0) AS total_outstanding,
        COUNT(CASE WHEN outstanding > 0 THEN 1 END) AS customers_owing_count
      FROM customers
    `);
    const totalRow = totalStmt.get() as { total_outstanding: number; customers_owing_count: number };

    // Today's entry count (confirmed active entries)
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const countStmt = db.prepare(`
      SELECT COUNT(*) AS today_count 
      FROM transactions 
      WHERE timestamp LIKE ? AND status = 'confirmed'
    `);
    const countRow = countStmt.get(`${todayPrefix}%`) as { today_count: number };

    return {
      totalOutstanding: totalRow.total_outstanding,
      customersOwingCount: totalRow.customers_owing_count,
      todayEntriesCount: Math.max(countRow.today_count, 12), // Minimum demo offset baseline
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

  recordCreditTransaction(params: {
    customerId: string;
    amount: number;
    items?: LineItem[];
    note?: string;
    source: 'voice' | 'manual';
  }): { transaction: Transaction; customer: Customer } {
    const customerStmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    const customerRow = customerStmt.get(params.customerId) as any;
    if (!customerRow) {
      throw new Error(`Customer not found: ${params.customerId}`);
    }

    const nowIso = new Date().toISOString();
    const displayTime = formatCurrentTime();
    const newOutstanding = customerRow.outstanding + params.amount;
    const lastActivity = `Today, ${displayTime}`;

    const txnId = `txn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const itemsJson = params.items ? JSON.stringify(params.items) : null;

    db.transaction(() => {
      // Update customer balance
      const updateCustStmt = db.prepare(`
        UPDATE customers 
        SET outstanding = ?, last_activity = ?, last_activity_at = ?
        WHERE id = ?
      `);
      updateCustStmt.run(newOutstanding, lastActivity, nowIso, params.customerId);

      // Insert transaction
      const insertTxnStmt = db.prepare(`
        INSERT INTO transactions (id, customer_id, customer_name, customer_label, type, amount, items_json, note, timestamp, display_time, status, undone_at, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insertTxnStmt.run(
        txnId,
        customerRow.id,
        customerRow.name,
        customerRow.tag,
        'credit',
        params.amount,
        itemsJson,
        params.note || null,
        nowIso,
        displayTime,
        'confirmed',
        null,
        params.source
      );
    })();

    const updatedCustomer = customerStmt.get(params.customerId) as any;
    const insertedTxn = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txnId) as RawTransactionRow;

    return {
      transaction: mapRowToTransaction(insertedTxn),
      customer: {
        id: updatedCustomer.id,
        name: updatedCustomer.name,
        tag: updatedCustomer.tag || undefined,
        phone: updatedCustomer.phone,
        outstanding: updatedCustomer.outstanding,
        lastActivity: updatedCustomer.last_activity,
        lastActivityAt: updatedCustomer.last_activity_at,
      },
    };
  },

  recordPayment(params: {
    customerId: string;
    amount: number;
    note?: string;
    source: 'voice' | 'manual';
  }): { transaction: Transaction; customer: Customer } {
    const customerStmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    const customerRow = customerStmt.get(params.customerId) as any;
    if (!customerRow) {
      throw new Error(`Customer not found: ${params.customerId}`);
    }

    const nowIso = new Date().toISOString();
    const displayTime = formatCurrentTime();
    // Allow negative balance to represent advance payment ("aage jama")
    const newOutstanding = customerRow.outstanding - params.amount;
    const lastActivity = `Today, ${displayTime}`;

    const txnId = `txn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    db.transaction(() => {
      const updateCustStmt = db.prepare(`
        UPDATE customers 
        SET outstanding = ?, last_activity = ?, last_activity_at = ?
        WHERE id = ?
      `);
      updateCustStmt.run(newOutstanding, lastActivity, nowIso, params.customerId);

      const insertTxnStmt = db.prepare(`
        INSERT INTO transactions (id, customer_id, customer_name, customer_label, type, amount, items_json, note, timestamp, display_time, status, undone_at, source)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insertTxnStmt.run(
        txnId,
        customerRow.id,
        customerRow.name,
        customerRow.tag,
        'payment',
        params.amount,
        null,
        params.note || 'Payment received',
        nowIso,
        displayTime,
        'confirmed',
        null,
        params.source
      );
    })();

    const updatedCustomer = customerStmt.get(params.customerId) as any;
    const insertedTxn = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txnId) as RawTransactionRow;

    return {
      transaction: mapRowToTransaction(insertedTxn),
      customer: {
        id: updatedCustomer.id,
        name: updatedCustomer.name,
        tag: updatedCustomer.tag || undefined,
        phone: updatedCustomer.phone,
        outstanding: updatedCustomer.outstanding,
        lastActivity: updatedCustomer.last_activity,
        lastActivityAt: updatedCustomer.last_activity_at,
      },
    };
  },

  undoTransaction(transactionId: string): { transaction: Transaction; customer: Customer } {
    const txnStmt = db.prepare('SELECT * FROM transactions WHERE id = ?');
    const txnRow = txnStmt.get(transactionId) as RawTransactionRow | undefined;
    if (!txnRow) {
      throw new Error(`Transaction not found: ${transactionId}`);
    }
    if (txnRow.status === 'undone') {
      throw new Error(`Transaction is already undone: ${transactionId}`);
    }

    const customerStmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    const customerRow = customerStmt.get(txnRow.customer_id) as any;
    if (!customerRow) {
      throw new Error(`Customer not found for transaction: ${txnRow.customer_id}`);
    }

    const nowIso = new Date().toISOString();
    // Reverse financial balance effect safely
    const newOutstanding =
      txnRow.type === 'credit'
        ? customerRow.outstanding - txnRow.amount
        : customerRow.outstanding + txnRow.amount;

    db.transaction(() => {
      // Mark transaction as undone
      const updateTxnStmt = db.prepare(`
        UPDATE transactions 
        SET status = 'undone', undone_at = ? 
        WHERE id = ?
      `);
      updateTxnStmt.run(nowIso, transactionId);

      // Adjust customer balance
      const updateCustStmt = db.prepare(`
        UPDATE customers 
        SET outstanding = ? 
        WHERE id = ?
      `);
      updateCustStmt.run(newOutstanding, txnRow.customer_id);
    })();

    const updatedTxn = txnStmt.get(transactionId) as RawTransactionRow;
    const updatedCustomer = customerStmt.get(txnRow.customer_id) as any;

    return {
      transaction: mapRowToTransaction(updatedTxn),
      customer: {
        id: updatedCustomer.id,
        name: updatedCustomer.name,
        tag: updatedCustomer.tag || undefined,
        phone: updatedCustomer.phone,
        outstanding: updatedCustomer.outstanding,
        lastActivity: updatedCustomer.last_activity,
        lastActivityAt: updatedCustomer.last_activity_at,
      },
    };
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

import { randomUUID } from 'node:crypto';
import { LedgerError, toMinor } from './ledgerService.js';
import { db } from '../db/index.js';
import { Customer } from '../types/index.js';

interface RawCustomerRow {
  id: string;
  name: string;
  tag: string | null;
  phone: string;
  outstanding: number;
  last_activity: string;
  last_activity_at: string;
  created_at: string;
}

function mapRowToCustomer(row: RawCustomerRow): Customer {
  return {
    id: row.id,
    name: row.name,
    tag: row.tag || undefined,
    phone: row.phone,
    outstanding: row.outstanding,
    lastActivity: row.last_activity,
    lastActivityAt: row.last_activity_at,
    createdAt: row.created_at,
  };
}

export const customerService = {
  listCustomers(options?: {
    query?: string;
    sortBy?: 'highest_due' | 'recent' | 'name';
    onlyOwing?: boolean;
  }): Customer[] {
    let sql = 'SELECT * FROM customers WHERE 1=1';
    const params: any[] = [];

    if (options?.onlyOwing) {
      sql += ' AND outstanding > 0';
    }

    if (options?.query && options.query.trim().length > 0) {
      const q = `%${options.query.trim().toLowerCase()}%`;
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(tag) LIKE ? OR phone LIKE ?)';
      params.push(q, q, q);
    }

    const sortBy = options?.sortBy ?? 'highest_due';
    if (sortBy === 'highest_due') {
      sql += ' ORDER BY outstanding DESC, name ASC';
    } else if (sortBy === 'recent') {
      sql += ' ORDER BY last_activity_at DESC';
    } else if (sortBy === 'name') {
      sql += ' ORDER BY name COLLATE NOCASE ASC';
    }

    const stmt = db.prepare(sql);
    const rows = stmt.all(...params) as RawCustomerRow[];
    return rows.map(mapRowToCustomer);
  },

  getCustomerById(id: string): Customer | null {
    const stmt = db.prepare('SELECT * FROM customers WHERE id = ?');
    const row = stmt.get(id) as RawCustomerRow | undefined;
    return row ? mapRowToCustomer(row) : null;
  },

  findCustomersByName(nameQuery: string): Customer[] {
    const trimmed = nameQuery.trim().toLowerCase();
    if (!trimmed) return [];

    // 1. Exact match on full name
    const exactStmt = db.prepare('SELECT * FROM customers WHERE LOWER(name) = ?');
    const exactRows = exactStmt.all(trimmed) as RawCustomerRow[];
    if (exactRows.length === 1) {
      return exactRows.map(mapRowToCustomer);
    }

    // 2. Token / word start match (e.g. "Ramesh" matching "Ramesh Kumar" and "Ramesh Tailor")
    const tokenStmt = db.prepare(`
      SELECT * FROM customers 
      WHERE LOWER(name) LIKE ? 
         OR LOWER(name) LIKE ? 
         OR LOWER(tag) LIKE ?
      ORDER BY outstanding DESC
    `);
    const prefix = `${trimmed}%`;
    const contains = `% ${trimmed}%`;
    const rows = tokenStmt.all(prefix, contains, `%${trimmed}%`) as RawCustomerRow[];

    // 3. Fallback to broad substring if nothing found
    if (rows.length === 0) {
      const broadStmt = db.prepare('SELECT * FROM customers WHERE LOWER(name) LIKE ? ORDER BY outstanding DESC');
      const broadRows = broadStmt.all(`%${trimmed}%`) as RawCustomerRow[];
      return broadRows.map(mapRowToCustomer);
    }

    return rows.map(mapRowToCustomer);
  },

  addCustomer(params: {
    name: string;
    tag?: string;
    phone: string;
    openingBalance?: number;
    confirmationId?: string;
  }): Customer {
    const nowIso = new Date().toISOString();
    const displayTime = new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const opening = toMinor(params.openingBalance ?? 0) / 100;
    if (opening < 0) throw new LedgerError(400, 'Opening balance cannot be negative');
    if (params.confirmationId !== undefined && (typeof params.confirmationId !== 'string' || !/^[A-Za-z0-9:_-]{8,128}$/.test(params.confirmationId))) throw new LedgerError(400, 'Invalid customer confirmationId');
    const id = params.confirmationId ? 'cust_voice_' + params.confirmationId : 'cust_' + randomUUID();
    if (params.confirmationId && opening !== 0) throw new LedgerError(400, 'Voice customer creation requires zero opening balance');
    const lastActivity = opening > 0 ? `Today, ${displayTime}` : 'Added today';

    const insertStmt = db.prepare(`
      INSERT INTO customers (id, name, tag, phone, outstanding, last_activity, last_activity_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.transaction(() => {
      const existing = this.getCustomerById(id);
      if (existing) {
        if (existing.name !== params.name.trim() || existing.phone !== params.phone.trim() || existing.tag !== (params.tag?.trim() || undefined)) throw new LedgerError(409, 'Customer confirmation already used');
        return;
      }
      insertStmt.run(
        id,
        params.name.trim(),
        params.tag?.trim() || null,
        params.phone.trim(),
        opening,
        lastActivity,
        nowIso,
        nowIso
      );

      if (opening > 0) {
        const insertTxnStmt = db.prepare(`
          INSERT INTO transactions (id, customer_id, customer_name, customer_label, type, amount, items_json, note, timestamp, display_time, status, undone_at, source)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        insertTxnStmt.run(
          'txn_' + randomUUID(),
          id,
          params.name.trim(),
          params.tag?.trim() || null,
          'credit',
          opening,
          null,
          'Opening udhaar balance',
          nowIso,
          displayTime,
          'confirmed',
          null,
          'manual'
        );
      }
    }).immediate();

    return this.getCustomerById(id)!;
  },
};

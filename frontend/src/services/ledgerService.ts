import { INITIAL_DEMO_CUSTOMERS, INITIAL_DEMO_TRANSACTIONS, SHOP_CONFIG } from '../data/demoData';
import { Customer, LedgerSummary, LineItem, Transaction } from '../types';
import { apiFetch } from './apiClient';

// In-memory demo store for fallback
let customersStore: Customer[] = INITIAL_DEMO_CUSTOMERS.map((c) => ({ ...c }));
let transactionsStore: Transaction[] = INITIAL_DEMO_TRANSACTIONS.map((t) => ({
  ...t,
  items: t.items ? t.items.map((item) => ({ ...item })) : undefined,
}));
let todayEntriesCount = SHOP_CONFIG.defaultTodayEntriesCount;

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function getCustomersSnapshot(): Customer[] {
  return customersStore.map((c) => ({ ...c }));
}

export function getTransactionsSnapshot(): Transaction[] {
  return transactionsStore.map((t) => ({
    ...t,
    items: t.items ? t.items.map((i) => ({ ...i })) : undefined,
  }));
}

export const ledgerService = {
  async getSummary(): Promise<LedgerSummary> {
    try {
      return await apiFetch<LedgerSummary>('/api/ledger/summary');
    } catch {
      const totalOutstanding = customersStore.reduce(
        (sum, c) => sum + (c.outstanding > 0 ? c.outstanding : 0),
        0
      );
      const customersOwingCount = customersStore.filter((c) => c.outstanding > 0).length;
      return {
        totalOutstanding,
        customersOwingCount,
        todayEntriesCount,
      };
    }
  },

  async getRecentTransactions(limit = 8): Promise<Transaction[]> {
    try {
      return await apiFetch<Transaction[]>(`/api/ledger/recent?limit=${limit}`);
    } catch {
      return transactionsStore.slice(0, limit).map((t) => ({ ...t }));
    }
  },

  async addCreditTransaction(params: {
    customerId: string;
    amount: number;
    items?: LineItem[];
    note?: string;
    source: 'voice' | 'manual';
  }): Promise<{ transaction: Transaction; customer: Customer }> {
    try {
      return await apiFetch<{ transaction: Transaction; customer: Customer }>('/api/transactions/credit', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    } catch {
      // In-memory fallback
      const customer = customersStore.find((c) => c.id === params.customerId);
      if (!customer) throw new Error('Customer not found');

      const nowIso = new Date().toISOString();
      const displayTime = formatCurrentTime();
      customer.outstanding += params.amount;
      customer.lastActivity = `Today, ${displayTime}`;
      customer.lastActivityAt = nowIso;

      const transaction: Transaction = {
        id: `txn_${Date.now()}`,
        customerId: customer.id,
        customerName: customer.name,
        customerLabel: customer.tag,
        type: 'credit',
        amount: params.amount,
        items: params.items,
        note: params.note,
        timestamp: nowIso,
        displayTime,
        status: 'confirmed',
        source: params.source,
      };

      transactionsStore = [transaction, ...transactionsStore];
      todayEntriesCount += 1;

      return {
        transaction: { ...transaction },
        customer: { ...customer },
      };
    }
  },

  async recordPayment(params: {
    customerId: string;
    amount: number;
    note?: string;
    source: 'voice' | 'manual';
  }): Promise<{ transaction: Transaction; customer: Customer }> {
    try {
      return await apiFetch<{ transaction: Transaction; customer: Customer }>('/api/transactions/payment', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    } catch {
      // In-memory fallback
      const customer = customersStore.find((c) => c.id === params.customerId);
      if (!customer) throw new Error('Customer not found');

      const nowIso = new Date().toISOString();
      const displayTime = formatCurrentTime();
      customer.outstanding -= params.amount;
      customer.lastActivity = `Today, ${displayTime}`;
      customer.lastActivityAt = nowIso;

      const transaction: Transaction = {
        id: `txn_${Date.now()}`,
        customerId: customer.id,
        customerName: customer.name,
        customerLabel: customer.tag,
        type: 'payment',
        amount: params.amount,
        note: params.note || 'Payment received',
        timestamp: nowIso,
        displayTime,
        status: 'confirmed',
        source: params.source,
      };

      transactionsStore = [transaction, ...transactionsStore];
      todayEntriesCount += 1;

      return {
        transaction: { ...transaction },
        customer: { ...customer },
      };
    }
  },

  async undoTransaction(transactionId: string): Promise<{ transaction: Transaction; customer: Customer }> {
    try {
      return await apiFetch<{ transaction: Transaction; customer: Customer }>(`/api/transactions/${transactionId}/undo`, {
        method: 'POST',
      });
    } catch {
      // In-memory fallback
      const txn = transactionsStore.find((t) => t.id === transactionId);
      if (!txn) throw new Error('Transaction not found');
      if (txn.status === 'undone') throw new Error('Transaction already undone');

      const customer = customersStore.find((c) => c.id === txn.customerId);
      if (!customer) throw new Error('Customer not found');

      if (txn.type === 'credit') {
        customer.outstanding -= txn.amount;
      } else {
        customer.outstanding += txn.amount;
      }

      txn.status = 'undone';
      txn.undoneAt = new Date().toISOString();
      todayEntriesCount = Math.max(0, todayEntriesCount - 1);

      return {
        transaction: { ...txn },
        customer: { ...customer },
      };
    }
  },

  async addCustomer(params: {
    name: string;
    tag?: string;
    phone: string;
    openingBalance?: number;
  }): Promise<Customer> {
    try {
      return await apiFetch<Customer>('/api/customers', {
        method: 'POST',
        body: JSON.stringify(params),
      });
    } catch {
      // In-memory fallback
      const nowIso = new Date().toISOString();
      const displayTime = formatCurrentTime();
      const opening = params.openingBalance && params.openingBalance > 0 ? params.openingBalance : 0;

      const newCustomer: Customer = {
        id: `cust_${Date.now()}`,
        name: params.name.trim(),
        tag: params.tag?.trim() || undefined,
        phone: params.phone.trim(),
        outstanding: opening,
        lastActivity: opening > 0 ? `Today, ${displayTime}` : 'Added today',
        lastActivityAt: nowIso,
      };

      customersStore = [newCustomer, ...customersStore];

      if (opening > 0) {
        transactionsStore = [
          {
            id: `txn_${Date.now()}`,
            customerId: newCustomer.id,
            customerName: newCustomer.name,
            customerLabel: newCustomer.tag,
            type: 'credit',
            amount: opening,
            note: 'Opening udhaar balance',
            timestamp: nowIso,
            displayTime,
            status: 'confirmed',
            source: 'manual',
          },
          ...transactionsStore,
        ];
        todayEntriesCount += 1;
      }

      return { ...newCustomer };
    }
  },

  prepareWhatsAppReminder(customer: Customer): { message: string; url: string } {
    const formattedBalance = customer.outstanding.toLocaleString('en-IN');
    const message = `Namaste ${customer.name} ji,\n${SHOP_CONFIG.shopName} mein aapka udhaar balance ₹${formattedBalance} hai.\nKripya suvidha anusar jama kara dein. Dhanyavaad!`;
    const digits = customer.phone.replace(/\D/g, '');
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    return { message, url };
  },
};

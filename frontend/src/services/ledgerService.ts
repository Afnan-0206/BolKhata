import { INITIAL_DEMO_CUSTOMERS, INITIAL_DEMO_TRANSACTIONS, SHOP_CONFIG } from '../data/demoData';
import { Customer, LedgerSummary, LineItem, Transaction } from '../types';
import { apiFetch } from './apiClient';

// In-memory demo store for fallback
const customersStore: Customer[] = INITIAL_DEMO_CUSTOMERS.map((c) => ({ ...c }));
const transactionsStore: Transaction[] = INITIAL_DEMO_TRANSACTIONS.map((t) => ({
  ...t,
  items: t.items ? t.items.map((item) => ({ ...item })) : undefined,
}));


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
        todayEntriesCount: transactionsStore.filter(t => t.status === 'confirmed' &&
          new Date(new Date(t.timestamp).getTime() + 330 * 60_000).toISOString().slice(0,10) ===
          new Date(Date.now() + 330 * 60_000).toISOString().slice(0,10)).length,
        isDemo: true,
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
    confirmationId: string;
    customerId: string;
    amount: number;
    items?: LineItem[];
    note?: string;
    source: 'voice' | 'manual';
  }): Promise<{ transaction: Transaction; customer: Customer }> {
    return apiFetch('/api/transactions/credit', { method: 'POST', body: JSON.stringify(params) });
  },

  async recordPayment(params: {
    confirmationId: string;
    customerId: string;
    amount: number;
    note?: string;
    source: 'voice' | 'manual';
  }): Promise<{ transaction: Transaction; customer: Customer }> {
    return apiFetch('/api/transactions/payment', { method: 'POST', body: JSON.stringify(params) });
  },

  async undoTransaction(transactionId: string): Promise<{ transaction: Transaction; customer: Customer }> {
    return apiFetch(`/api/transactions/${transactionId}/undo`, { method: 'POST' });
  },

  async addCustomer(params: {
    name: string;
    tag?: string;
    phone: string;
    openingBalance?: number;
    confirmationId?: string;
  }): Promise<Customer> {
    return apiFetch('/api/customers', { method: 'POST', body: JSON.stringify(params) });
  },

  prepareWhatsAppReminder(customer: Customer): { message: string; url: string } {
    const formattedBalance = customer.outstanding.toLocaleString('en-IN');
    const message = `Namaste ${customer.name} ji,\n${SHOP_CONFIG.shopName} mein aapka udhaar balance ₹${formattedBalance} hai.\nKripya suvidha anusar jama kara dein. Dhanyavaad!`;
    const digits = customer.phone.replace(/\D/g, '');
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    return { message, url };
  },
};

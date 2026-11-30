import { Customer, Transaction } from '../types';
import { apiFetch } from './apiClient';
import { getCustomersSnapshot, getTransactionsSnapshot } from './ledgerService';

export const customerService = {
  async listCustomers(options?: {
    query?: string;
    sortBy?: 'highest_due' | 'recent' | 'name';
    onlyOwing?: boolean;
  }): Promise<Customer[]> {
    try {
      const params = new URLSearchParams();
      if (options?.query) params.set('query', options.query);
      if (options?.sortBy) params.set('sortBy', options.sortBy);
      if (options?.onlyOwing) params.set('onlyOwing', 'true');

      const url = `/api/customers${params.toString() ? `?${params.toString()}` : ''}`;
      return await apiFetch<Customer[]>(url);
    } catch {
      // Safe offline fallback
      let list = getCustomersSnapshot();
      if (options?.onlyOwing) {
        list = list.filter((c) => c.outstanding > 0);
      }
      if (options?.query && options.query.trim().length > 0) {
        const q = options.query.trim().toLowerCase();
        list = list.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            (c.tag && c.tag.toLowerCase().includes(q)) ||
            c.phone.toLowerCase().includes(q)
        );
      }
      const sortBy = options?.sortBy ?? 'highest_due';
      if (sortBy === 'highest_due') {
        list.sort((a, b) => b.outstanding - a.outstanding || a.name.localeCompare(b.name));
      } else if (sortBy === 'recent') {
        list.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
      } else if (sortBy === 'name') {
        list.sort((a, b) => a.name.localeCompare(b.name));
      }
      return list;
    }
  },

  async getCustomerById(customerId: string): Promise<Customer | null> {
    try {
      return await apiFetch<Customer>(`/api/customers/${customerId}`);
    } catch {
      const list = getCustomersSnapshot();
      return list.find((c) => c.id === customerId) ?? null;
    }
  },

  async getCustomerTransactions(customerId: string): Promise<Transaction[]> {
    try {
      return await apiFetch<Transaction[]>(`/api/customers/${customerId}/transactions`);
    } catch {
      const all = getTransactionsSnapshot();
      return all.filter((t) => t.customerId === customerId);
    }
  },
};

import { Search, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AddCustomerModal } from '../components/AddCustomerModal';
import { SlidingTabs } from '../components/SlidingTabs';
import { customerService } from '../services/customerService';
import { Customer, LedgerSummary } from '../types';
import { CustomerDetailPage } from './CustomerDetailPage';

interface CustomersPageProps {
  summary: LedgerSummary;
  refreshKey: number;
  selectedCustomerId: string | null;
  onSelectCustomer: (customerId: string) => void;
  onBackToList: () => void;
  onLedgerUpdated: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

type SortOption = 'highest_due' | 'recent' | 'name';

export function CustomersPage({
  summary,
  refreshKey,
  selectedCustomerId,
  onSelectCustomer,
  onBackToList,
  onLedgerUpdated,
  onToast,
}: CustomersPageProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('highest_due');
  const [onlyOwing, setOnlyOwing] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    customerService
      .listCustomers({ query, sortBy, onlyOwing })
      .then((data) => {
        if (active) {
          setCustomers(data);
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [query, sortBy, onlyOwing, refreshKey]);

  const activeDesktopId = selectedCustomerId ?? customers[0]?.id ?? null;

  return (
    <div className="app-container">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:h-full md:min-h-0">
        {/* Left Pane: Search + Customer Directory */}
        <div className="md:col-span-5 flex flex-col gap-3 md:min-h-0">
          <div className="bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-4 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-zinc-400 block">
                  Customer Directory
                </span>
                <span className="font-display text-xl font-bold text-white tabular-nums">
                  ₹{summary.totalOutstanding.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    onlyOwing
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                  }`}
                  onClick={() => setOnlyOwing((prev) => !prev)}
                  aria-pressed={onlyOwing}
                >
                  Pending ({summary.customersOwingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setAddCustomerOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition-colors"
                >
                  <UserPlus size={13} aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="relative mb-3">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                style={{ height: 40, fontSize: '0.875rem' }}
                placeholder="Search name, area, or phone..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search customers"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <SlidingTabs
              size="sm"
              value={sortBy}
              onChange={setSortBy}
              className="w-full justify-between"
              items={[
                { id: 'highest_due', label: 'Highest Due' },
                { id: 'recent', label: 'Recent' },
                { id: 'name', label: 'A–Z' },
              ]}
            />
          </div>

          <div className="flex-1 md:min-h-0 overflow-y-auto bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06]">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton-row" aria-hidden="true">
                  <div style={{ width: '50%' }}>
                    <div className="skeleton-bar" style={{ width: '70%', marginBottom: 8 }} />
                    <div className="skeleton-bar" style={{ width: '45%', height: 10 }} />
                  </div>
                  <div className="skeleton-bar" style={{ width: 64 }} />
                </div>
              ))
            ) : customers.length === 0 ? (
              <div className="empty-state">
                <p className="font-semibold text-zinc-200 mb-1">No matching customers</p>
                <p className="text-xs text-zinc-500">
                  Try another name or clear the search filter.
                </p>
              </div>
            ) : (
              customers.map((customer) => {
                const isSelected = customer.id === activeDesktopId;
                const isSettled = customer.outstanding === 0;
                return (
                  <button
                    key={customer.id}
                    type="button"
                    onClick={() => onSelectCustomer(customer.id)}
                    className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-emerald-500/10 border-l-2 border-l-emerald-400'
                        : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-zinc-100">
                          {customer.name}
                        </span>
                        {customer.tag && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400">
                            {customer.tag}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">
                        {customer.lastActivity}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          customer.outstanding < 0
                            ? 'text-emerald-400'
                            : isSettled
                              ? 'text-zinc-500'
                              : 'text-zinc-100'
                        }`}
                      >
                        ₹{Math.abs(customer.outstanding).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {customer.outstanding < 0
                          ? 'Advance'
                          : isSettled
                            ? 'Settled'
                            : 'Baaki'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Desktop Inline Customer Detail Inspector */}
        <div className="hidden md:flex md:col-span-7 flex-col md:min-h-0 overflow-y-auto bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          {activeDesktopId ? (
            <CustomerDetailPage
              customerId={activeDesktopId}
              onBack={onBackToList}
              onLedgerUpdated={onLedgerUpdated}
              onToast={onToast}
              embedded
            />
          ) : (
            <div className="empty-state my-auto">
              Select a customer from the left to view their ledger.
            </div>
          )}
        </div>
      </div>

      <AddCustomerModal
        open={addCustomerOpen}
        onClose={() => setAddCustomerOpen(false)}
        onCreated={async (newId) => {
          await onLedgerUpdated();
          onSelectCustomer(newId);
        }}
        onToast={onToast}
      />
    </div>
  );
}

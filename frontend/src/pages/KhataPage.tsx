import { useMemo, useState } from 'react';
import { SlidingTabs } from '../components/SlidingTabs';
import { VoiceStatus } from '../components/VoiceStatus';
import { SHOP_CONFIG } from '../data/demoData';
import { useVoiceFlow } from '../hooks/useVoiceFlow';
import { LedgerSummary, Transaction } from '../types';

interface KhataPageProps {
  summary: LedgerSummary;
  recentTransactions: Transaction[];
  onLedgerUpdated: () => Promise<void>;
  onSelectCustomer: (customerId: string) => void;
  onViewAllCustomers: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  onSpeak?: (text: string) => void;
}

type ActivityFilter = 'all' | 'credit' | 'payment';

export function KhataPage({
  summary,
  recentTransactions,
  onLedgerUpdated,
  onSelectCustomer,
  onViewAllCustomers,
  onToast,
  onSpeak,
}: KhataPageProps) {
  const voice = useVoiceFlow({ onLedgerUpdated, onToast, onSpeak });
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  const filteredTransactions = useMemo(() => {
    if (activityFilter === 'all') return recentTransactions;
    return recentTransactions.filter((t) => t.type === activityFilter);
  }, [recentTransactions, activityFilter]);

  return (
    <div className="app-container">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:h-full md:min-h-0">
        {/* Left/Main Column: KPI Bento + Voice Stage */}
        <div className="md:col-span-7 flex flex-col gap-4 md:min-h-0">
          {/* 3-Card KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="col-span-2 sm:col-span-1 bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-3 sm:p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                  Kul Udhaar
                </span>
                {SHOP_CONFIG.isDemoMode && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400 font-mono">
                    DEMO
                  </span>
                )}
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums">
                ₹{summary.totalOutstanding.toLocaleString('en-IN')}
              </div>
              <div className="mt-2.5 h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((summary.totalOutstanding / 20000) * 100))}%` }}
                />
              </div>
            </div>

            <div className="bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-3.5 sm:p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block mb-1">
                Customers Owing
              </span>
              <div className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums">
                {summary.customersOwingCount}
              </div>
              <span className="text-[11px] text-zinc-500 mt-1 block">
                Active pending dues
              </span>
            </div>

            <div className="bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-3.5 sm:p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block mb-1">
                Today&apos;s Entries
              </span>
              <div className="font-display text-xl sm:text-2xl font-bold text-emerald-400 tabular-nums">
                {summary.todayEntriesCount}
              </div>
              <span className="text-[11px] text-zinc-500 mt-1 block">
                Voice &amp; manual
              </span>
            </div>
          </div>

          {/* Voice Hero Stage */}
          <div className="flex-1 md:min-h-0 flex flex-col">
            <VoiceStatus
              flowState={voice.flowState}
              liveTranscript={voice.liveTranscript}
              speechSupported={voice.speechSupported}
              speechLanguage={voice.speechLanguage}
              onSelectLanguage={voice.setSpeechLanguage}
              selectedScenario={voice.selectedScenario}
              onSelectScenario={voice.setSelectedScenario}
              pendingDraft={voice.pendingDraft}
              errorInfo={voice.errorInfo}
              successInfo={voice.successInfo}
              isSubmitting={voice.isSubmitting}
              onPressStart={voice.startListening}
              onPressEnd={voice.stopListeningAndProcess}
              onConfirm={voice.confirmDraft}
              onCancel={voice.cancelDraft}
              onResolveCustomer={voice.resolveCustomerChoice}
              onResolveAmount={voice.resolveAmountChoice}
              onOpenCustomer={onSelectCustomer}
              onReset={voice.reset}
            />
          </div>
        </div>

        {/* Right Column: Recent Activity Feed */}
        <aside className="md:col-span-5 bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl flex flex-col md:h-full md:min-h-0 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="p-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Recent Activity
              </h2>
              <p className="text-xs text-zinc-500">Tap any row to open customer khata</p>
            </div>
            <SlidingTabs
              size="sm"
              value={activityFilter}
              onChange={setActivityFilter}
              items={[
                { id: 'all', label: 'All' },
                { id: 'credit', label: 'Udhaar' },
                { id: 'payment', label: 'Paid' },
              ]}
            />
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
            {filteredTransactions.length === 0 ? (
              <div className="empty-state">Abhi koi entry nahi hai.</div>
            ) : (
              filteredTransactions.map((txn) => {
                const isCredit = txn.type === 'credit';
                const isUndone = txn.status === 'undone';
                const itemSummary =
                  txn.items && txn.items.length > 0
                    ? txn.items.map((i) => `${i.quantity} ${i.name}`).join(', ')
                    : txn.note;

                return (
                  <button
                    key={txn.id}
                    type="button"
                    onClick={() => onSelectCustomer(txn.customerId)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors"
                  >
                    <div className={`min-w-0 flex-1 ${isUndone ? 'row-undone' : ''}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-zinc-100">
                          {txn.customerName}
                        </span>
                        {txn.customerLabel && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-400">
                            {txn.customerLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-400 truncate mt-0.5">
                        {isCredit ? 'Udhaar added' : 'Payment received'}
                        {itemSummary ? ` · ${itemSummary}` : ''}
                        {isUndone ? ' (Undone)' : ''}
                      </div>
                    </div>

                    <div className={`text-right shrink-0 ${isUndone ? 'row-undone' : ''}`}>
                      <div
                        className={`text-sm font-bold tabular-nums ${
                          isCredit ? 'text-zinc-100' : 'text-emerald-400'
                        }`}
                      >
                        {isCredit ? '+' : '−'}₹{txn.amount.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-zinc-500">{txn.displayTime}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-white/[0.07] flex items-center justify-between text-xs shrink-0 bg-white/[0.01]">
            <span className="text-zinc-500">
              Showing {filteredTransactions.length} entries
            </span>
            <button
              type="button"
              onClick={onViewAllCustomers}
              className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              View all customers &rarr;
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

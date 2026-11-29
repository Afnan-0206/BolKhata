import { MessageCircle, Mic } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { WhatsAppReminderDialog } from '../components/ConfirmationDialog';
import { customerService } from '../services/customerService';
import { ledgerService } from '../services/ledgerService';
import { Customer, LedgerSummary, Transaction } from '../types';

interface DuesOverviewPageProps {
  summary: LedgerSummary;
  recentTransactions: Transaction[];
  refreshKey: number;
  onSelectCustomer: (customerId: string) => void;
  onGoToVoice: () => void;
}

const VOICE_EXAMPLES = [
  {
    hindi: '"Ramesh ke khate mein 2 kilo aata aur ek namak likh do."',
    tag: 'Add Udhaar',
  },
  {
    hindi: '"Suresh ne 200 rupaye jama kar diye."',
    tag: 'Record Payment',
  },
  {
    hindi: '"Priya ke kitne paise baaki hain?"',
    tag: 'Check Balance',
  },
];

export function DuesOverviewPage({
  summary,
  recentTransactions,
  refreshKey,
  onSelectCustomer,
  onGoToVoice,
}: DuesOverviewPageProps) {
  const [owingCustomers, setOwingCustomers] = useState<Customer[]>([]);
  const [reminderCustomer, setReminderCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    let active = true;
    customerService
      .listCustomers({ sortBy: 'highest_due', onlyOwing: true })
      .then((list) => {
        if (active) setOwingCustomers(list);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const maxDue = owingCustomers[0]?.outstanding || 1;

  const { totalCredits, totalPayments } = useMemo(() => {
    return recentTransactions
      .filter((t) => t.status === 'confirmed')
      .reduce(
        (acc, t) => {
          if (t.type === 'credit') acc.totalCredits += t.amount;
          else acc.totalPayments += t.amount;
          return acc;
        },
        { totalCredits: 0, totalPayments: 0 },
      );
  }, [recentTransactions]);

  const totalFlow = totalCredits + totalPayments || 1;
  const paymentPct = Math.round((totalPayments / totalFlow) * 100);
  const reminderData = reminderCustomer
    ? ledgerService.prepareWhatsAppReminder(reminderCustomer)
    : null;

  return (
    <div className="app-container">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:h-full md:min-h-0">
        {/* Left: Pending Dues Leaderboard with Sliding Ratio Bars */}
        <section className="md:col-span-7 bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl flex flex-col md:min-h-0 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="p-4 sm:p-5 border-b border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Pending Dues Leaderboard
              </h2>
              <p className="text-xs text-zinc-400">
                &ldquo;Aaj kis kis ka baaki hai?&rdquo; &mdash; {owingCustomers.length} customers owing ₹
                {summary.totalOutstanding.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
            {owingCustomers.map((customer) => {
              const barPct = Math.max(6, Math.round((customer.outstanding / maxDue) * 100));
              return (
                <div
                  key={customer.id}
                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCustomer(customer.id)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-sm font-semibold text-zinc-100 truncate">
                        {customer.name}
                        {customer.tag && (
                          <span className="ml-2 text-[11px] font-normal text-zinc-400">
                            ({customer.tag})
                          </span>
                        )}
                      </span>
                      <span className="text-sm font-bold text-white tabular-nums shrink-0">
                        ₹{customer.outstanding.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500/90 to-emerald-400 transition-all duration-500 ease-out"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReminderCustomer(customer)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-emerald-500/15 border border-white/[0.08] hover:border-emerald-500/35 text-xs font-medium text-zinc-300 hover:text-emerald-300 transition-colors"
                    title={`Prepare WhatsApp reminder for ${customer.name}`}
                  >
                    <MessageCircle size={13} aria-hidden="true" />
                    <span className="hidden sm:inline">Remind</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Recent Flow Split + Voice Phrase Guide */}
        <div className="md:col-span-5 flex flex-col gap-4 md:min-h-0 md:overflow-y-auto">
          <section className="bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 block mb-2">
              Recent Ledger Flow
            </span>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <div className="text-xs text-zinc-400">Udhaar Added</div>
                <div className="font-display text-xl font-bold text-white tabular-nums">
                  ₹{totalCredits.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-zinc-400">Payments Received</div>
                <div className="font-display text-xl font-bold text-emerald-400 tabular-nums">
                  ₹{totalPayments.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden flex">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${paymentPct}%` }}
                title={`Payments: ${paymentPct}%`}
              />
              <div
                className="h-full bg-amber-500/80 transition-all duration-500"
                style={{ width: `${100 - paymentPct}%` }}
                title={`Udhaar: ${100 - paymentPct}%`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-zinc-500 mt-2">
              <span>{paymentPct}% recovered</span>
              <span>{100 - paymentPct}% credit</span>
            </div>
          </section>

          <section className="flex-1 bg-[#0c0d10]/72 backdrop-blur-md border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div>
              <h3 className="font-display text-base font-bold text-white mb-1">
                Voice Command Guide
              </h3>
              <p className="text-xs text-zinc-400 mb-4">
                Speak naturally in Hindi, Kannada, Tamil, or English.
              </p>

              <div className="flex flex-col gap-3">
                {VOICE_EXAMPLES.map((ex, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]"
                  >
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 block mb-1">
                      {ex.tag}
                    </span>
                    <p className="text-xs text-zinc-200">{ex.hindi}</p>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToVoice}
              className="btn btn-primary w-full mt-4"
            >
              <Mic size={17} aria-hidden="true" />
              <span>Go to Voice Ledger</span>
            </button>
          </section>
        </div>
      </div>

      {reminderCustomer && reminderData && (
        <WhatsAppReminderDialog
          open={Boolean(reminderCustomer)}
          customerName={reminderCustomer.name}
          message={reminderData.message}
          url={reminderData.url}
          onClose={() => setReminderCustomer(null)}
        />
      )}
    </div>
  );
}

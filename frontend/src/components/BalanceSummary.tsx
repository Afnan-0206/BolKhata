import { LedgerSummary } from '../types';

interface BalanceSummaryProps {
  summary: LedgerSummary;
  isDemoData?: boolean;
}

export function BalanceSummary({ summary, isDemoData = true }: BalanceSummaryProps) {
  return (
    <section className="balance-strip" aria-label="Ledger summary">
      <div>
        <div className="balance-primary-label">
          <span>Kul Udhaar Baaki</span>
          {isDemoData && <span className="demo-tag">Demo data</span>}
        </div>
        <div className="balance-primary-value tabular-nums">
          ₹{summary.totalOutstanding.toLocaleString('en-IN')}
        </div>
      </div>

      <div className="balance-secondary-metrics">
        <div className="balance-metric-item">
          <span className="balance-metric-value tabular-nums">
            {summary.customersOwingCount}
          </span>
          <span className="balance-metric-label">Customers owing</span>
        </div>
        <div className="balance-metric-item">
          <span className="balance-metric-value tabular-nums">
            {summary.todayEntriesCount}
          </span>
          <span className="balance-metric-label">Today&apos;s entries</span>
        </div>
      </div>
    </section>
  );
}

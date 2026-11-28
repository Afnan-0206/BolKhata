import { Transaction } from '../types';

interface RecentActivityProps {
  transactions: Transaction[];
  onSelectCustomer: (customerId: string) => void;
  onViewAllCustomers: () => void;
}

export function RecentActivity({
  transactions,
  onSelectCustomer,
  onViewAllCustomers,
}: RecentActivityProps) {
  return (
    <section aria-label="Recent activity">
      <div className="section-header">
        <h2 className="section-title">Recent Activity</h2>
        <button
          type="button"
          className="section-link"
          onClick={onViewAllCustomers}
        >
          All customers &rarr;
        </button>
      </div>

      <div className="ledger-list">
        {transactions.length === 0 ? (
          <div className="empty-state">Abhi koi entry nahi hai.</div>
        ) : (
          transactions.map((txn) => {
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
                className="ledger-row"
                onClick={() => onSelectCustomer(txn.customerId)}
              >
                <div className={`ledger-row-main ${isUndone ? 'row-undone' : ''}`}>
                  <div className="ledger-row-title">
                    <span>{txn.customerName}</span>
                    {txn.customerLabel && (
                      <span className="preview-tag">{txn.customerLabel}</span>
                    )}
                  </div>
                  <div className="ledger-row-sub">
                    {isCredit ? 'Udhaar added' : 'Payment received'}
                    {itemSummary ? ` · ${itemSummary}` : ''}
                    {isUndone ? ' (Undone)' : ''}
                  </div>
                </div>

                <div className={`ledger-row-right ${isUndone ? 'row-undone' : ''}`}>
                  <div
                    className={`tabular-nums ${
                      isCredit ? 'amount-credit' : 'amount-payment'
                    }`}
                  >
                    {isCredit ? '+' : ''}₹{txn.amount.toLocaleString('en-IN')}
                  </div>
                  <div className="ledger-row-sub">{txn.displayTime}</div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}

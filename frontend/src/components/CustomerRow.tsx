import { ChevronRight } from 'lucide-react';
import { Customer } from '../types';

interface CustomerRowProps {
  customer: Customer;
  onSelect: (customerId: string) => void;
}

export function CustomerRow({ customer, onSelect }: CustomerRowProps) {
  const isSettled = customer.outstanding === 0;

  return (
    <button
      type="button"
      className="ledger-row"
      onClick={() => onSelect(customer.id)}
    >
      <div className="ledger-row-main">
        <div className="ledger-row-title">
          <span>{customer.name}</span>
          {customer.tag && <span className="preview-tag">{customer.tag}</span>}
        </div>
        <div className="ledger-row-sub">
          Last activity: {customer.lastActivity}
        </div>
      </div>

      <div
        className="ledger-row-right"
        style={{ display: 'flex', alignItems: 'center', gap: 10 }}
      >
        <div>
          <div
            className={`tabular-nums ${
              isSettled ? 'amount-settled' : 'amount-credit'
            }`}
          >
            ₹{customer.outstanding.toLocaleString('en-IN')}
          </div>
          <div className="ledger-row-sub">
            {isSettled ? 'Settled' : 'Baaki'}
          </div>
        </div>
        <ChevronRight size={18} color="var(--text-muted)" aria-hidden="true" />
      </div>
    </button>
  );
}

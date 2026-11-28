import { Check, RotateCcw } from 'lucide-react';
import { PendingVoiceDraft } from '../types';

interface TransactionPreviewProps {
  draft: PendingVoiceDraft;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function TransactionPreview({
  draft,
  isSubmitting,
  onConfirm,
  onCancel,
}: TransactionPreviewProps) {
  const isPayment = draft.intent === 'payment';
  const expectedBalance = isPayment
    ? Math.max(0, draft.currentOutstanding - draft.amount)
    : draft.currentOutstanding + draft.amount;

  return (
    <div className="voice-panel" aria-live="polite">
      {draft.transcript && (
        <div className="voice-transcript">
          &ldquo;{draft.transcript}&rdquo;
        </div>
      )}

      <div className="preview-header">
        <div>
          <h2 className="preview-customer">{draft.customerName}</h2>
          {draft.customerTag && (
            <span className="preview-tag">{draft.customerTag}</span>
          )}
        </div>
        <span className={`preview-type-badge ${isPayment ? '' : 'is-credit'}`}>
          {isPayment ? 'Payment Received' : 'Udhaar Entry'}
        </span>
      </div>

      {isPayment ? (
        <table className="items-table">
          <tbody>
            <tr>
              <td>Current Udhaar</td>
              <td className="num tabular-nums">
                ₹{draft.currentOutstanding.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr>
              <td>Payment Received</td>
              <td className="num tabular-nums amount-payment">
                −₹{draft.amount.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="total-row">
              <td>Remaining Balance</td>
              <td className="num tabular-nums">
                ₹{expectedBalance.toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>
      ) : (
        <table className="items-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Quantity</th>
              <th className="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {(draft.items ?? []).map((item, idx) => (
              <tr key={idx}>
                <td>{item.name}</td>
                <td>{item.quantity}</td>
                <td className="num tabular-nums">
                  ₹{item.amount.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
            <tr className="total-row">
              <td colSpan={2}>Total</td>
              <td className="num tabular-nums">
                ₹{draft.amount.toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>
      )}

      <div className="voice-question">{draft.confirmationPrompt}</div>

      <div className="action-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isSubmitting}
          onClick={onConfirm}
        >
          <Check size={18} aria-hidden="true" />
          <span>{isSubmitting ? 'Saving...' : 'Haan, save karein'}</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          <RotateCcw size={17} aria-hidden="true" />
          <span>Nahi, dobara bolen</span>
        </button>
      </div>
    </div>
  );
}

import { ArrowLeft, IndianRupee, MessageCircle, Phone, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState, useRef } from 'react';
import {
  ConfirmationDialog,
  WhatsAppReminderDialog,
} from '../components/ConfirmationDialog';
import { customerService } from '../services/customerService';
import { ledgerService } from '../services/ledgerService';
import { Customer, Transaction } from '../types';

interface CustomerDetailPageProps {
  customerId: string;
  onBack: () => void;
  onLedgerUpdated: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  embedded?: boolean;
}

export function CustomerDetailPage({
  customerId,
  onBack,
  onLedgerUpdated,
  onToast,
  embedded = false,
}: CustomerDetailPageProps) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Payment dialog state
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const paymentConfirmation = useRef<{ key: string; id: string } | null>(null);
  const paymentPending = useRef(false);

  // Undo dialog state
  const [undoTarget, setUndoTarget] = useState<Transaction | null>(null);
  const [isUndoing, setIsUndoing] = useState(false);

  // WhatsApp reminder dialog state
  const [reminderOpen, setReminderOpen] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    const [cust, txns] = await Promise.all([
      customerService.getCustomerById(customerId),
      customerService.getCustomerTransactions(customerId),
    ]);
    setCustomer(cust);
    setTransactions(txns);
    setIsLoading(false);
  }, [customerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenPayment = () => {
    if (!customer) return;
    setPaymentAmount(customer.outstanding > 0 ? String(customer.outstanding) : '');
    setPaymentOpen(true);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || paymentPending.current) return;
    const amt = Number(paymentAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onToast('error', 'Please enter a valid payment amount.');
      return;
    }

    const key = JSON.stringify([customer.id, amt]);
    if (paymentConfirmation.current && paymentConfirmation.current.key !== key) {
      onToast("error", "Retry the original payment before editing it.");
      return;
    }
    paymentConfirmation.current ??= { key, id: crypto.randomUUID() };
    paymentPending.current = true;
    setIsSubmittingPayment(true);
    try {
      await ledgerService.recordPayment({
        confirmationId: paymentConfirmation.current.id,
        customerId: customer.id,
        amount: amt,
        note: 'Manual payment entry',
        source: 'manual',
      });
      paymentConfirmation.current = null;
      setPaymentOpen(false);
      await loadData();
      await onLedgerUpdated();
      onToast('success', `₹${amt.toLocaleString('en-IN')} payment recorded for ${customer.name}`);
    } catch {
      onToast('error', 'Payment save nahi ho saka. Dobara koshish karein.');
    } finally {
      paymentPending.current = false;
      setIsSubmittingPayment(false);
    }
  };

  const handleConfirmUndo = async () => {
    if (!undoTarget || isUndoing) return;
    setIsUndoing(true);
    try {
      await ledgerService.undoTransaction(undoTarget.id);
      setUndoTarget(null);
      await loadData();
      await onLedgerUpdated();
      onToast('info', 'Transaction undone and balance updated.');
    } catch {
      onToast('error', 'Undo failed. Please try again.');
    } finally {
      setIsUndoing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="app-container">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: 16 }}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back</span>
        </button>
        <div className="ledger-list">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton-row" aria-hidden="true">
              <div className="skeleton-bar" style={{ width: '55%' }} />
              <div className="skeleton-bar" style={{ width: 64 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="app-container">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: 16 }}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back</span>
        </button>
        <div className="ledger-list">
          <div className="empty-state">Customer not found.</div>
        </div>
      </div>
    );
  }

  const parsedPayment = Number(paymentAmount) || 0;
  const rawRemaining = customer.outstanding - parsedPayment;
  const isAdvanceResult = rawRemaining < 0;
  const expectedRemaining = Math.abs(rawRemaining);
  const reminder = ledgerService.prepareWhatsAppReminder(customer);

  return (
    <div className={embedded ? 'w-full' : 'app-container'}>
      {!embedded && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onBack}
          style={{ marginBottom: 14 }}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back</span>
        </button>
      )}

      <section
        className="voice-stage"
        style={{ alignItems: 'stretch', textAlign: 'left', padding: 20, marginBottom: 20 }}
        aria-label="Customer summary"
      >
        <div className="preview-header" style={{ marginBottom: 8 }}>
          <div>
            <h1 style={{ fontSize: '1.375rem', fontWeight: 700 }}>{customer.name}</h1>
            {customer.tag && (
              <span className="preview-tag">{customer.tag}</span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {customer.outstanding < 0 ? 'Advance (Aage Jama)' : 'Outstanding Balance'}
            </div>
            <div
              className="balance-primary-value tabular-nums"
              style={{
                color: customer.outstanding > 0 ? 'var(--text-primary)' : 'var(--accent-primary)',
              }}
            >
              ₹{Math.abs(customer.outstanding).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.875rem',
            color: 'var(--text-secondary)',
            marginBottom: 18,
          }}
        >
          <Phone size={14} aria-hidden="true" />
          <span>{customer.phone}</span>
          <span>&middot;</span>
          <span>Last: {customer.lastActivity}</span>
        </div>

        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenPayment}
          >
            <IndianRupee size={17} aria-hidden="true" />
            <span>Record Payment</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={customer.outstanding <= 0}
            onClick={() => setReminderOpen(true)}
          >
            <MessageCircle size={17} aria-hidden="true" />
            <span>WhatsApp Reminder</span>
          </button>
        </div>
      </section>

      <div className="section-header">
        <h2 className="section-title">Transaction History</h2>
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
          {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="ledger-list">
        {transactions.length === 0 ? (
          <div className="empty-state">
            Is customer ke liye abhi koi transaction history nahi hai.
          </div>
        ) : (
          transactions.map((txn) => {
            const isCredit = txn.type === 'credit';
            const isUndone = txn.status === 'undone';
            const itemSummary =
              txn.items && txn.items.length > 0
                ? txn.items.map((i) => `${i.quantity} ${i.name} (₹${i.amount})`).join(', ')
                : txn.note;

            return (
              <div key={txn.id} className="ledger-row" style={{ cursor: 'default' }}>
                <div className={`ledger-row-main ${isUndone ? 'row-undone' : ''}`}>
                  <div className="ledger-row-title">
                    <span>{isCredit ? 'Udhaar added' : 'Payment received'}</span>
                  </div>
                  <div className="ledger-row-sub">
                    {itemSummary || (isCredit ? 'Credit entry' : 'Payment')}
                    {' · '}
                    {txn.displayTime}
                    {isUndone ? ' · Undone' : ''}
                  </div>
                </div>

                <div
                  className="ledger-row-right"
                  style={{ display: 'flex', alignItems: 'center', gap: 12 }}
                >
                  <div
                    className={`tabular-nums ${
                      isUndone
                        ? 'row-undone amount-settled'
                        : isCredit
                          ? 'amount-credit'
                          : 'amount-payment'
                    }`}
                  >
                    {isCredit ? '+' : '−'}₹{txn.amount.toLocaleString('en-IN')}
                  </div>

                  {!isUndone && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setUndoTarget(txn)}
                      title="Undo this transaction"
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Undo</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Record Payment Dialog */}
      <ConfirmationDialog
        open={paymentOpen}
        title={`Record Payment — ${customer.name}`}
        description="Confirm payment received before updating the ledger."
        onClose={() => setPaymentOpen(false)}
      >
        <form onSubmit={handleConfirmPayment}>
          <div style={{ marginBottom: 14 }}>
            <label htmlFor="payment-amount-input" className="field-label">
              Payment Amount (₹)
            </label>
            <input
              id="payment-amount-input"
              type="number"
              min="0.01"
              step="0.01"
              className="text-input tabular-nums"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="Enter amount"
              required
              autoFocus
            />
          </div>

          <table className="items-table" style={{ marginBottom: 18 }}>
            <tbody>
              <tr>
                <td>Current Outstanding</td>
                <td className="num tabular-nums">
                  ₹{customer.outstanding.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td>Payment Received</td>
                <td className="num tabular-nums amount-payment">
                  −₹{parsedPayment.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr className="total-row">
                <td>{isAdvanceResult ? 'Advance (Aage Jama)' : 'Expected Remaining'}</td>
                <td className="num tabular-nums" style={isAdvanceResult ? { color: 'var(--accent-primary)' } : undefined}>
                  ₹{expectedRemaining.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="action-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmittingPayment || parsedPayment <= 0}
            >
              {isSubmittingPayment ? 'Saving...' : 'Confirm Payment'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isSubmittingPayment}
              onClick={() => setPaymentOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      </ConfirmationDialog>

      {/* Undo Transaction Dialog */}
      <ConfirmationDialog
        open={Boolean(undoTarget)}
        title="Undo this transaction?"
        description="This entry will stay in history marked as Undone, and the customer's balance will be adjusted."
        onClose={() => setUndoTarget(null)}
      >
        {undoTarget && (
          <>
            <div
              style={{
                backgroundColor: 'var(--bg-subtle)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                marginBottom: 16,
                fontSize: '0.9375rem',
              }}
            >
              <strong>
                {undoTarget.type === 'credit' ? 'Udhaar added' : 'Payment received'}
              </strong>{' '}
              &mdash;{' '}
              <span className="tabular-nums">
                ₹{undoTarget.amount.toLocaleString('en-IN')}
              </span>{' '}
              ({undoTarget.displayTime})
            </div>
            <div className="action-row">
              <button
                type="button"
                className="btn btn-danger-outline"
                disabled={isUndoing}
                onClick={handleConfirmUndo}
              >
                {isUndoing ? 'Undoing...' : 'Yes, Undo Entry'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isUndoing}
                onClick={() => setUndoTarget(null)}
              >
                Keep Entry
              </button>
            </div>
          </>
        )}
      </ConfirmationDialog>

      {/* WhatsApp Reminder Dialog */}
      <WhatsAppReminderDialog
        open={reminderOpen}
        customerName={customer.name}
        message={reminder.message}
        url={reminder.url}
        onClose={() => setReminderOpen(false)}
      />
    </div>
  );
}

import { useState } from 'react';
import { ConfirmationDialog } from './ConfirmationDialog';
import { ledgerService } from '../services/ledgerService';
import { Customer, TransactionType } from '../types';

interface QuickEntryModalProps {
  open: boolean;
  customers: Customer[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function QuickEntryModal({
  open,
  customers,
  onClose,
  onSuccess,
  onToast,
}: QuickEntryModalProps) {
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [type, setType] = useState<TransactionType>('credit');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const effectiveCustomerId = customerId || customers[0]?.id || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!effectiveCustomerId || !Number.isFinite(numAmount) || numAmount <= 0) {
      onToast('error', 'Please select a customer and enter a valid amount.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (type === 'credit') {
        await ledgerService.addCreditTransaction({
          customerId: effectiveCustomerId,
          amount: numAmount,
          note: note.trim() || 'Manual udhaar entry',
          source: 'manual',
        });
      } else {
        await ledgerService.recordPayment({
          customerId: effectiveCustomerId,
          amount: numAmount,
          note: note.trim() || 'Manual payment received',
          source: 'manual',
        });
      }
      setAmount('');
      setNote('');
      await onSuccess();
      onClose();
      onToast(
        'success',
        `${type === 'credit' ? 'Udhaar' : 'Payment'} of ₹${numAmount.toLocaleString('en-IN')} saved`,
      );
    } catch {
      onToast('error', 'Could not save entry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ConfirmationDialog
      open={open}
      title="Quick Manual Entry"
      description="Typed fallback when the shop is noisy."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="quick-entry-type" className="field-label">
            Entry Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('credit')}
              className={`btn btn-sm ${type === 'credit' ? 'btn-primary' : 'btn-secondary'}`}
            >
              + Udhaar (Credit)
            </button>
            <button
              type="button"
              onClick={() => setType('payment')}
              className={`btn btn-sm ${type === 'payment' ? 'btn-primary' : 'btn-secondary'}`}
            >
              − Payment Received
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="quick-entry-customer" className="field-label">
            Customer
          </label>
          <select
            id="quick-entry-customer"
            value={effectiveCustomerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="text-input"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id} style={{ background: '#111317', color: '#f4f4f5' }}>
                {c.name}
                {c.tag ? ` (${c.tag})` : ''} — ₹{c.outstanding.toLocaleString('en-IN')}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="quick-entry-amount" className="field-label">
            Amount (₹)
          </label>
          <input
            id="quick-entry-amount"
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 150"
            className="text-input tabular-nums"
            required
          />
        </div>

        <div>
          <label htmlFor="quick-entry-note" className="field-label">
            Items / Note (optional)
          </label>
          <input
            id="quick-entry-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. 2 kg Aata, 1 Namak"
            className="text-input"
          />
        </div>

        <div className="action-row">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Entry'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </ConfirmationDialog>
  );
}

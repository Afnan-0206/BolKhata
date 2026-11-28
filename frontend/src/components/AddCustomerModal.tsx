import { useState } from 'react';
import { ledgerService } from '../services/ledgerService';
import { ConfirmationDialog } from './ConfirmationDialog';

interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (customerId: string) => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function AddCustomerModal({
  open,
  onClose,
  onCreated,
  onToast,
}: AddCustomerModalProps) {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [openingBalance, setOpeningBalance] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onToast('error', 'Please enter the customer name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const customer = await ledgerService.addCustomer({
        name,
        tag,
        phone: phone.trim() || '+91 98000 00000',
        openingBalance: Number(openingBalance) || 0,
      });
      setName('');
      setTag('');
      setPhone('+91 ');
      setOpeningBalance('');
      await onCreated(customer.id);
      onClose();
      onToast('success', `${customer.name} added to BolKhata`);
    } catch {
      onToast('error', 'Could not add customer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ConfirmationDialog
      open={open}
      title="Add New Customer"
      description="Add a customer to your digital udhaar ledger. Use Area/Tag to distinguish duplicate names."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div>
          <label htmlFor="new-cust-name" className="field-label">
            Customer Name *
          </label>
          <input
            id="new-cust-name"
            type="text"
            className="text-input"
            placeholder="e.g. Ramesh Kirana"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="new-cust-tag" className="field-label">
            Area / Landmark (optional)
          </label>
          <input
            id="new-cust-tag"
            type="text"
            className="text-input"
            placeholder="e.g. Sector 4, Main Market"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="new-cust-phone" className="field-label">
            WhatsApp Phone
          </label>
          <input
            id="new-cust-phone"
            type="tel"
            className="text-input tabular-nums"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="new-cust-opening" className="field-label">
            Opening Udhaar (₹, optional)
          </label>
          <input
            id="new-cust-opening"
            type="number"
            min="0"
            step="1"
            className="text-input tabular-nums"
            placeholder="0"
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
          />
        </div>

        <div className="action-row mt-1">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : 'Add Customer'}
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

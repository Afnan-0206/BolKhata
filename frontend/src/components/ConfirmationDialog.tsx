import { ExternalLink } from 'lucide-react';
import { ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  onClose,
  children,
}: ConfirmationDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-panel">
        <h2 id="dialog-title" className="dialog-title">
          {title}
        </h2>
        {description && <p className="dialog-desc">{description}</p>}
        {children}
      </div>
    </div>,
    document.body,
  );
}

interface WhatsAppReminderDialogProps {
  open: boolean;
  customerName: string;
  message: string;
  url: string;
  onClose: () => void;
}

export function WhatsAppReminderDialog({
  open,
  customerName,
  message,
  url,
  onClose,
}: WhatsAppReminderDialogProps) {
  return (
    <ConfirmationDialog
      open={open}
      title={`WhatsApp Reminder — ${customerName}`}
      description="Review the message below before opening WhatsApp."
      onClose={onClose}
    >
      <div className="whatsapp-preview-box">{message}</div>
      <div className="action-row">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          onClick={onClose}
          style={{ textDecoration: 'none' }}
        >
          <span>Continue to WhatsApp</span>
          <ExternalLink size={16} aria-hidden="true" />
        </a>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </ConfirmationDialog>
  );
}

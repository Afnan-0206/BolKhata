export type NavTab = 'khata' | 'customers' | 'overview';

export type TransactionType = 'credit' | 'payment';

export type TransactionStatus = 'confirmed' | 'undone';

export interface LineItem {
  name: string;
  quantity: string;
  amount: number;
}

export interface Transaction {
  id: string;
  customerId: string;
  customerName: string;
  customerLabel?: string;
  type: TransactionType;
  amount: number;
  items?: LineItem[];
  note?: string;
  timestamp: string; // ISO string
  displayTime: string;
  status: TransactionStatus;
  undoneAt?: string;
  source: 'voice' | 'manual';
}

export interface Customer {
  id: string;
  name: string;
  /** Disambiguator for duplicate names, e.g., "Sector 4" or "Main Market" */
  tag?: string;
  phone: string;
  outstanding: number;
  lastActivity: string;
  lastActivityAt: string; // ISO string for sorting
}

export interface LedgerSummary {
  totalOutstanding: number;
  customersOwingCount: number;
  todayEntriesCount: number;
  isDemo?: boolean;
}

export type VoiceFlowState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'confirmation'
  | 'balance_inquiry'
  | 'success'
  | 'error';

export type VoiceErrorCode =
  | 'UNCLEAR_SPEECH'
  | 'AMBIGUOUS_CUSTOMER'
  | 'CONFIRM_AMOUNT'
  | 'MIC_PERMISSION_DENIED'
  | 'GENERIC';

export interface PendingVoiceDraft {
  draftId: string;
  intent: 'credit' | 'payment' | 'balance_inquiry';
  transcript: string;
  customerId: string;
  customerName: string;
  customerTag?: string;
  currentOutstanding: number;
  amount: number;
  items?: LineItem[];
  confirmationPrompt: string;
}

export interface VoiceErrorInfo {
  code: VoiceErrorCode;
  message: string;
  transcript?: string;
  candidates?: Customer[];
  /** Used when user needs to confirm/enter an amount */
  partialDraft?: Omit<PendingVoiceDraft, 'amount'> & { suggestedAmount?: number };
}

export interface VoiceSuccessInfo {
  transactionId?: string;
  customerId: string;
  customerName: string;
  type: TransactionType;
  amount: number;
  updatedBalance: number;
  message: string;
}

export type DemoVoiceScenarioId =
  | 'credit_ramesh'
  | 'payment_suresh'
  | 'inquiry_priya'
  | 'ambiguous_ramesh'
  | 'unclear_speech'
  | 'confirm_amount';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

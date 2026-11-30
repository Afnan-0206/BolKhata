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
  tag?: string;
  phone: string;
  outstanding: number; // can be negative for advance balance
  lastActivity: string;
  lastActivityAt: string; // ISO string
  createdAt?: string;
}

export interface LedgerSummary {
  totalOutstanding: number;
  customersOwingCount: number;
  todayEntriesCount: number;
}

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

export interface VoiceProcessResult {
  ok: boolean;
  draft?: PendingVoiceDraft;
  error?: VoiceErrorInfo;
  actionTaken?: 'query_all_dues' | 'undo';
  data?: any;
}

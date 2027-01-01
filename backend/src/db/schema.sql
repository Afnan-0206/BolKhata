-- BolKhata SQLite Database Schema

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tag TEXT,
  phone TEXT NOT NULL,
  outstanding INTEGER NOT NULL DEFAULT 0,
  last_activity TEXT NOT NULL,
  last_activity_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_label TEXT,
  type TEXT NOT NULL CHECK(type IN ('credit', 'payment')),
  amount INTEGER NOT NULL,
  items_json TEXT,
  note TEXT,
  timestamp TEXT NOT NULL,
  display_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'undone')),
  undone_at TEXT,
  source TEXT NOT NULL DEFAULT 'voice' CHECK(source IN ('voice', 'manual')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  intent TEXT NOT NULL CHECK(intent IN ('credit', 'payment', 'balance_inquiry')),
  transcript TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_tag TEXT,
  current_outstanding INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  items_json TEXT,
  confirmation_prompt TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'cancelled')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS idx_transactions_customer_id ON transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_timestamp ON transactions(timestamp);
CREATE INDEX IF NOT EXISTS idx_drafts_status ON drafts(status);

-- Persisted confirmation IDs are unique across credit and payment.
CREATE TABLE IF NOT EXISTS ledger_confirmations (
  confirmation_id TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  transaction_id TEXT NOT NULL UNIQUE REFERENCES transactions(id) ON DELETE CASCADE
);

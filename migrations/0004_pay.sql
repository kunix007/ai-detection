-- Payment records (owner-accounts.md, Selling contract). One row per verified
-- webhook event, deduped on the provider's event id, plus the order rows the
-- status endpoint and the owner's revenue read count on.
CREATE TABLE IF NOT EXISTS shipsite_pay_events (
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  mode TEXT NOT NULL,
  receipt TEXT,
  received_at TEXT NOT NULL,
  PRIMARY KEY (provider, event_id)
);

CREATE TABLE IF NOT EXISTS shipsite_pay_orders (
  order_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  mode TEXT NOT NULL,
  plan_id TEXT,
  tier_id TEXT,
  product_id TEXT,
  session_id TEXT,
  subscription_id TEXT,
  customer_email TEXT,
  amount_usd REAL,
  currency TEXT,
  status TEXT NOT NULL,
  project_id TEXT,
  occurred_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS shipsite_pay_orders_session ON shipsite_pay_orders (session_id);

-- The checkout route's own return tokens: the payment provider's success URL
-- carries none of its session ids back (plain URL, no placeholder), so the
-- site maps its own one-time token to the session it opened for it.
CREATE TABLE IF NOT EXISTS shipsite_pay_sessions (
  token TEXT PRIMARY KEY,
  session_id TEXT,
  provider TEXT NOT NULL,
  mode TEXT NOT NULL,
  plan_id TEXT,
  tier_id TEXT,
  status TEXT NOT NULL,
  back_path TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

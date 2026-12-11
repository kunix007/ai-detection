-- 2026-12-12: per-visitor rate limiting for the contact form.
-- One fixed-hour bucket per visitor (the x-shipsite-qa-visit header when a
-- probe sends one, else the visitor's address); the Worker counts messages
-- into it and refuses past 8 per hour with 429 rate_limited.
CREATE TABLE IF NOT EXISTS shipsite_contact_rate (
  visitor_key TEXT PRIMARY KEY,
  window_start TEXT NOT NULL,
  count INTEGER NOT NULL
);

// The D1 schema the routes need, ensured at first use so a fresh environment
// (the build check's tool smoke, a deploy before its migrations are applied)
// never answers 5xx storage_failed for a missing table. migrations/ stays the
// record of what the owner's databases hold; keep these statements in sync
// with migrations/0001_contact.sql and migrations/0002_events.sql.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
    id TEXT PRIMARY KEY,
    path TEXT,
    payload TEXT,
    created_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS shipsite_events (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    path TEXT,
    props TEXT,
    occurred_at TEXT NOT NULL,
    sid TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS shipsite_contact_rate (
    visitor_key TEXT PRIMARY KEY,
    window_start TEXT NOT NULL,
    count INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS shipsite_events_occurred_at ON shipsite_events (occurred_at)`,
];

const ensured = new WeakMap();

export function ensureSchema(db) {
  let promise = ensured.get(db);
  if (!promise) {
    promise = db.batch(SCHEMA.map((sql) => db.prepare(sql))).then(() => undefined);
    promise.catch(() => ensured.delete(db));
    ensured.set(db, promise);
  }
  return promise;
}

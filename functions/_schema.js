// Yeni tablolar ve sütunlar ilk istekte kendiliğinden oluşur; mevcut veriler silinmez.
let ready;

async function migrate(db) {
  await db.batch([
    'CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, value TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1)',
    "CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, data BLOB NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))",
    "CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, action TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))",
  ].map((sql) => db.prepare(sql)));
  try {
    await db.prepare('ALTER TABLE users ADD COLUMN banned INTEGER NOT NULL DEFAULT 0').run();
  } catch (error) {
    if (!String(error.message).includes('duplicate column')) throw error;
  }
}

export function ensureSchema(env) {
  ready ??= migrate(env.DB).catch((error) => { ready = undefined; throw error; });
  return ready;
}

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
export function openStore(directory = 'data') {
  mkdirSync(directory, { recursive: true });
  const db = new DatabaseSync(`${directory}/haqvoice.sqlite`);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES sessions(token), version INTEGER NOT NULL, payload TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS cases_owner ON cases(owner);
    CREATE TABLE IF NOT EXISTS guest_profiles (owner TEXT PRIMARY KEY REFERENCES sessions(token), payload TEXT NOT NULL);`);
  const digest = token => createHash('sha256').update(token).digest('hex');
  return {
    db,
    session(token) { if (!token) return false; return !!db.prepare('SELECT token FROM sessions WHERE token=? AND expires>?').get(digest(token), Date.now()); },
    createSession() { const token = randomBytes(32).toString('hex'); db.prepare('INSERT INTO sessions VALUES (?,?)').run(digest(token), Date.now() + 7 * 86400000); return token; },
    profile(token) { const row=db.prepare('SELECT payload FROM guest_profiles WHERE owner=?').get(digest(token));return row?JSON.parse(row.payload):null; },
    setProfile(token, profile) { db.prepare('INSERT INTO guest_profiles VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET payload=excluded.payload').run(digest(token),JSON.stringify(profile)); },
    list(token) { return db.prepare('SELECT payload FROM cases WHERE owner=? ORDER BY rowid DESC').all(digest(token)).map(r => JSON.parse(r.payload)); },
    get(id, token) { const r = db.prepare('SELECT payload FROM cases WHERE id=? AND owner=?').get(id, digest(token)); return r ? JSON.parse(r.payload) : null; },
    create(c, token) { db.prepare('INSERT INTO cases VALUES (?,?,?,?)').run(c.id, digest(token), c.version, JSON.stringify(c)); },
    save(c, token, version) { return db.prepare('UPDATE cases SET payload=?,version=? WHERE id=? AND owner=? AND version=?').run(JSON.stringify(c), c.version, c.id, digest(token), version).changes === 1; },
    remove(id, token) { return db.prepare('DELETE FROM cases WHERE id=? AND owner=?').run(id, digest(token)).changes === 1; }
  };
}

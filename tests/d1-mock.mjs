import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function metadata(info = {}) {
  return { changes: Number(info.changes ?? 0), last_row_id: Number(info.lastInsertRowid ?? 0), duration: 0 };
}
class Statement {
  constructor(db, sql, values = []) { this.db = db; this.sql = sql; this.values = values; }
  bind(...values) { return new Statement(this.db, this.sql, values); }
  _stmt() { return this.db.prepare(this.sql); }
  async all() {
    const stmt = this._stmt();
    if (stmt.columns().length) return { success: true, results: stmt.all(...this.values).map(row => ({...row})), meta: metadata() };
    return this.run();
  }
  async first(column) {
    const row = this._stmt().get(...this.values);
    if (!row) return null;
    return column == null ? {...row} : row[column] ?? null;
  }
  async run() {
    const stmt = this._stmt();
    return { success: true, results: [], meta: metadata(stmt.run(...this.values)) };
  }
  async raw(options = {}) {
    const stmt = this._stmt();
    const headings = stmt.columns().map(c => c.name);
    stmt.setReturnArrays(true);
    const rows = stmt.all(...this.values);
    return options.columnNames ? [headings, ...rows] : rows;
  }
}
export function createD1({filename=':memory:', migrations = new URL('../drizzle/', import.meta.url)} = {}) {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON');
  const names = readdirSync(migrations).filter(x => x.endsWith('.sql')).sort();
  for (const name of names) db.exec(readFileSync(new URL(name, migrations), 'utf8'));
  const D1 = {
    prepare(sql) { return new Statement(db, sql); },
    async batch(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = [];
        for (const statement of statements) result.push(await statement.all());
        db.exec('COMMIT');
        return result;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    async exec(sql) { return db.exec(sql); },
    withSession() { return D1; },
  };
  return { DB: D1, db };
}

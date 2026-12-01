// The published app uses the same Drizzle queries as Next.js. sql.js runs them
// against SQLite WASM; IndexedDB holds the learner's private database snapshot.
import initSqlJs from 'sql.js';

let db, engine, store, revision = -1, dirty = false;
const databaseName = 'linguapulse-public-progress';
export async function openProgress() {
  engine = await initSqlJs({locateFile: () => new URL('./sql-wasm.wasm', document.baseURI).href});
  store = await new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('progress');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function read(key) {
  return new Promise((resolve, reject) => {
    const request = store.transaction('progress').objectStore('progress').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function save() {
  const bytes = db.export();
  const nextRevision = revision + 1;
  await new Promise((resolve, reject) => {
    const tx = store.transaction('progress', 'readwrite');
    const records = tx.objectStore('progress');
    records.put(bytes, 'database');
    records.put(nextRevision, 'revision');
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
  revision = nextRevision;
  dirty = false;
}
// Serialize requests across tabs. Refresh the in-memory copy if another tab wrote.
export function withProgress(action) {
  return navigator.locks.request(databaseName, async () => {
    const latest = (await read('revision')) ?? 0;
    if (revision !== latest) {
      db?.close();
      db = new engine.Database(await read('database'));
      revision = latest;
      dirty = false;
    }
    try {
      const result = await action();
      if (dirty && result instanceof Response && !result.ok) {
        revision = -1; // Discard partial changes before serving another request.
      } else if (dirty) await save();
      return result;
    } catch (error) {
      revision = -1;
      throw error;
    }
  });
}

function bind(args) {
  if (args.length === 1 && args[0]?.constructor === Object) {
    return Object.fromEntries(Object.entries(args[0]).map(([key, value]) => ['@'+key, value]));
  }
  return args;
}
class Statement {
  constructor(sql) { this.sql = sql; }
  raw() { this.arrays = true; return this; }
  rows(args, first) {
    const stmt = db.prepare(this.sql);
    try {
      stmt.bind(bind(args));
      const rows = [];
      while (stmt.step()) {
        rows.push(this.arrays ? stmt.get() : stmt.getAsObject());
        if (first) break;
      }
      return first ? rows[0] : rows;
    } finally { stmt.free(); }
  }
  all(...args) { return this.rows(args, false); }
  get(...args) { return this.rows(args, true); }
  run(...args) {
    db.run(this.sql, bind(args));
    dirty = true;
    return {changes: db.getRowsModified(), lastInsertRowid: db.exec('SELECT last_insert_rowid()')[0].values[0][0]};
  }
}
export const sqlite = {
  prepare: sql => new Statement(sql),
  exec(sql) { db.exec(sql); dirty = true; },
  transaction(fn) {
    const run = (...args) => {
      db.run('BEGIN');
      try { const result = fn(...args); db.run('COMMIT'); return result; }
      catch (error) { db.run('ROLLBACK'); throw error; }
    };
    run.deferred = run.immediate = run.exclusive = run;
    return run;
  },
};

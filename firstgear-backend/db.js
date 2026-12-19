// Uses better-sqlite3 when available (e.g. Node 20/22 with prebuilt binaries),
// and gracefully falls back to Node's built-in node:sqlite (DatabaseSync)
// so the server runs out-of-the-box on Node 24/26 without native compilation.

let BetterSqlite3 = null;
try {
  BetterSqlite3 = require('better-sqlite3');
} catch {
  BetterSqlite3 = null;
}

if (BetterSqlite3) {
  module.exports = BetterSqlite3;
} else {
  const { DatabaseSync } = require('node:sqlite');

  function normalizeSqliteError(err) {
    if (err && typeof err.message === 'string') {
      if (err.errcode === 2067 || err.message.includes('UNIQUE constraint failed')) {
        err.code = 'SQLITE_CONSTRAINT_UNIQUE';
      } else if (err.errcode === 787 || err.message.includes('FOREIGN KEY constraint failed')) {
        err.code = 'SQLITE_CONSTRAINT_FOREIGNKEY';
      }
    }
    return err;
  }

  function toPlainRow(row) {
    return row ? { ...row } : row;
  }

  class DatabaseAdapter {
    constructor(filePath) {
      this._db = new DatabaseSync(filePath);
    }

    pragma(statement) {
      return this._db.exec(`PRAGMA ${statement}`);
    }

    exec(sql) {
      return this._db.exec(sql);
    }

    prepare(sql) {
      const stmt = this._db.prepare(sql);
      return {
        get: (...params) => {
          try {
            return toPlainRow(stmt.get(...params));
          } catch (err) {
            throw normalizeSqliteError(err);
          }
        },
        all: (...params) => {
          try {
            return stmt.all(...params).map(toPlainRow);
          } catch (err) {
            throw normalizeSqliteError(err);
          }
        },
        run: (...params) => {
          try {
            return stmt.run(...params);
          } catch (err) {
            throw normalizeSqliteError(err);
          }
        },
      };
    }

    transaction(fn) {
      return (...args) => {
        this._db.exec('BEGIN');
        try {
          const result = fn(...args);
          this._db.exec('COMMIT');
          return result;
        } catch (err) {
          this._db.exec('ROLLBACK');
          throw normalizeSqliteError(err);
        }
      };
    }

    close() {
      return this._db.close();
    }
  }

  module.exports = DatabaseAdapter;
}

const path = require('path');
const dbPath = path.join(__dirname, 'nyaya_sathi.db');

let db;

try {
  // Try loading better-sqlite3 first
  const Database = require('better-sqlite3');
  db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
} catch (e) {
  // Fallback to built-in node:sqlite module (Node 22+)
  console.log('Using built-in node:sqlite module...');
  const { DatabaseSync } = require('node:sqlite');
  const nativeDb = new DatabaseSync(dbPath);
  nativeDb.exec('PRAGMA foreign_keys = ON;');

  // Polyfill better-sqlite3 API wrapper over node:sqlite DatabaseSync
  db = {
    exec: (sql) => nativeDb.exec(sql),
    prepare: (sql) => {
      const stmt = nativeDb.prepare(sql);
      return {
        run: (...params) => stmt.run(...params),
        get: (...params) => stmt.get(...params),
        all: (...params) => stmt.all(...params)
      };
    },
    transaction: (fn) => {
      return (...args) => {
        nativeDb.exec('BEGIN IMMEDIATE');
        try {
          const res = fn(...args);
          nativeDb.exec('COMMIT');
          return res;
        } catch (err) {
          nativeDb.exec('ROLLBACK');
          throw err;
        }
      };
    },
    pragma: (pragmaStr) => nativeDb.exec(`PRAGMA ${pragmaStr};`)
  };
}

// Create DDL Schemas
db.exec(`
  CREATE TABLE IF NOT EXISTS cases (
    case_id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_number TEXT UNIQUE NOT NULL,
    type TEXT CHECK(type IN ('civil', 'criminal')) NOT NULL,
    status TEXT DEFAULT 'registered',
    judge_name TEXT,
    summary TEXT,
    is_archived INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS parties (
    party_id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    role TEXT CHECK(role IN ('plaintiff', 'defendant', 'prosecutor', 'lawyer')) NOT NULL,
    phone TEXT,
    email TEXT,
    FOREIGN KEY(case_id) REFERENCES cases(case_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    log_id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    admin_id TEXT DEFAULT 'system',
    action TEXT NOT NULL,
    previous_state TEXT,
    new_state TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(case_id) REFERENCES cases(case_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS hearings (
    hearing_id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    status TEXT DEFAULT 'scheduled',
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(case_id) REFERENCES cases(case_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS documents (
    doc_id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    doc_name TEXT NOT NULL,
    file_path TEXT,
    status TEXT CHECK(status IN ('required', 'submitted', 'missing')) DEFAULT 'missing',
    FOREIGN KEY(case_id) REFERENCES cases(case_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    notif_id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    recipient_phone TEXT,
    message TEXT NOT NULL,
    channel TEXT DEFAULT 'in-app',
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(case_id) REFERENCES cases(case_id) ON DELETE CASCADE
  );
`);

// Migration helper for existing databases
try {
  db.exec('ALTER TABLE documents ADD COLUMN file_path TEXT;');
} catch (e) {
  // Column already exists, ignore
}

try {
  db.exec('ALTER TABLE cases ADD COLUMN is_archived INTEGER DEFAULT 0;');
} catch (e) {}

// Auto-seeding routine if cases table is empty
const countStmt = db.prepare('SELECT COUNT(*) as count FROM cases');
const { count } = countStmt.get();

if (count === 0) {
  console.log('Seeding initial district court cases into nyaya_sathi.db...');

  const insertCase = db.prepare(`
    INSERT INTO cases (case_number, type, status, judge_name, summary)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertParty = db.prepare(`
    INSERT INTO parties (case_id, name, role, phone, email)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertHearing = db.prepare(`
    INSERT INTO hearings (case_id, date, status, reason)
    VALUES (?, ?, ?, ?)
  `);

  const insertDoc = db.prepare(`
    INSERT INTO documents (case_id, doc_name, status)
    VALUES (?, ?, ?)
  `);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (case_id, recipient_phone, message, channel)
    VALUES (?, ?, ?, ?)
  `);

  const seedTransaction = db.transaction(() => {
    // Case 1: KTM-2026-0891
    const case1Result = insertCase.run('KTM-2026-0891', 'civil', 'registered', 'Hon. R. Sharma', 'Property boundary and land ownership dispute in Kathmandu');
    const case1Id = case1Result.lastInsertRowid;

    insertParty.run(case1Id, 'Hari Prasad Dahal', 'plaintiff', '9841234567', 'hari.dahal@gmail.com');
    insertParty.run(case1Id, 'Ramesh Kumar Shrestha', 'defendant', '9818765432', 'ramesh.shrestha@gmail.com');
    insertParty.run(case1Id, 'Adv. Gita Adhikari', 'lawyer', '9851098765', 'gita.law@gmail.com');

    insertHearing.run(case1Id, '2026-08-20', 'scheduled', 'Initial Case Registration & First Hearing');

    insertDoc.run(case1Id, 'Land Ownership Certificate (Lalpurja)', 'submitted');
    insertDoc.run(case1Id, 'Citizenship Certificate Copy', 'submitted');
    insertDoc.run(case1Id, 'Boundary Survey Map', 'missing');

    insertNotif.run(case1Id, '9841234567', 'Case KTM-2026-0891 registered. Initial hearing scheduled for 2026-08-20.', 'in-app');
    insertNotif.run(case1Id, '9818765432', 'Notice issued for Case KTM-2026-0891. Initial hearing scheduled for 2026-08-20.', 'in-app');

    // Case 2: PAT-2026-0412
    const case2Result = insertCase.run('PAT-2026-0412', 'criminal', 'registered', 'Hon. S. Adhikari', 'Financial fraud and banking scam investigation');
    const case2Id = case2Result.lastInsertRowid;

    insertParty.run(case2Id, 'Government of Nepal / District Attorney', 'prosecutor', '9841234567', 'prosecutor.lalitpur@gov.np');
    insertParty.run(case2Id, 'Bikram Thapa', 'defendant', '9818765432', 'bikram.t@gmail.com');

    insertHearing.run(case2Id, '2026-08-22', 'scheduled', 'Evidence Review & Witness Testimony');

    insertDoc.run(case2Id, 'Police FIR Copy', 'submitted');
    insertDoc.run(case2Id, 'Bank Transaction Statement', 'submitted');
    insertDoc.run(case2Id, 'Auditor Audit Report', 'required');

    insertNotif.run(case2Id, '9841234567', 'Case PAT-2026-0412 registered. Hearing scheduled for 2026-08-22.', 'in-app');
    insertNotif.run(case2Id, '9818765432', 'Summons issued for Case PAT-2026-0412 for 2026-08-22.', 'in-app');

    // Case 3: BKT-2026-0105
    const case3Result = insertCase.run('BKT-2026-0105', 'civil', 'registered', 'Hon. M. Karki', 'Commercial construction contract breach and compensation claim');
    const case3Id = case3Result.lastInsertRowid;

    insertParty.run(case3Id, 'Bhaktapur Builders Pvt. Ltd.', 'plaintiff', '9841234567', 'contact@bktbuilders.com');
    insertParty.run(case3Id, 'Sunshine Housing Enterprises', 'defendant', '9818765432', 'info@sunshine.com');

    insertHearing.run(case3Id, '2026-08-28', 'scheduled', 'Pre-trial Settlement Conference');

    insertDoc.run(case3Id, 'Construction Agreement Contract', 'submitted');
    insertDoc.run(case3Id, 'Payment Invoice Receipts', 'submitted');
    insertDoc.run(case3Id, 'Site Inspection Report', 'missing');

    insertNotif.run(case3Id, '9841234567', 'Case BKT-2026-0105 registered. Hearing scheduled for 2026-08-28.', 'in-app');
    insertNotif.run(case3Id, '9818765432', 'Notice issued for Case BKT-2026-0105. Hearing scheduled for 2026-08-28.', 'in-app');
  });

  seedTransaction();
  console.log('Auto-seeding completed successfully.');
}

module.exports = db;

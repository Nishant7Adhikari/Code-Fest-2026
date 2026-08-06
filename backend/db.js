// DB Skeleton - To be completed by Pahichan
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'nyaya_sathi.db');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

module.exports = db;

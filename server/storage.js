'use strict';
const mysql = require('mysql2/promise');
const fs = require('node:fs');
const path = require('node:path');

async function openStorage() {
  const filename = process.env.SHINOBI_DB_CONFIG || path.join(__dirname, '..', 'database.local.json');
  const options = JSON.parse(fs.readFileSync(filename, 'utf8'));
  const pool = mysql.createPool({ ...options, connectionLimit: 5, charset: 'utf8mb4' });
  await pool.query(`CREATE TABLE IF NOT EXISTS accounts (
    username VARCHAR(24) PRIMARY KEY, salt CHAR(32) NOT NULL, verifier CHAR(64) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS characters (
    id CHAR(48) PRIMARY KEY, username VARCHAR(24) NOT NULL, profile LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (username) REFERENCES accounts(username) ON DELETE CASCADE)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS sessions (
    digest CHAR(64) PRIMARY KEY, username VARCHAR(24) NOT NULL, character_id CHAR(48), expires BIGINT NOT NULL,
    FOREIGN KEY (username) REFERENCES accounts(username) ON DELETE CASCADE,
    FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE)`);
  const [rows] = await pool.query('SELECT id, username, profile FROM characters');
  const characters = new Map(rows.map(row => [row.id, { username: row.username, profile: JSON.parse(row.profile) }]));
  const pending = new Map();
  let writing = Promise.resolve();
  return {
    pool, characters,
    save(id, profile) { pending.set(id, JSON.stringify(profile)); },
    forget(id) { pending.delete(id); },
    async flush() {
      writing = writing.catch(() => {}).then(async () => {
        for (const [id, serialized] of pending) {
          await pool.execute('UPDATE characters SET profile=? WHERE id=?', [serialized, id]);
          if (pending.get(id) === serialized) pending.delete(id);
        }
      });
      return writing;
    },
  };
}
module.exports = { openStorage };

#!/usr/bin/env node
// Simple migration runner: executes all .sql files in ../migrations in alphabetical order
const fs = require('fs');
const path = require('path');
const pool = require('../db/index');

async function run() {
  const migrationsDir = path.join(__dirname, '..', '..', 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    console.log('Running', file);
    // split on ; for simple scripts
    const statements = sql.split(/;\s*\n/).map(s=>s.trim()).filter(Boolean);
    const conn = await pool.getConnection();
    try {
      for (const st of statements) {
        await conn.query(st);
      }
    } finally {
      conn.release();
    }
  }
  console.log('Migrations complete');
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });

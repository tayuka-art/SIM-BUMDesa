const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { randomUUID: uuidv4 } = require('node:crypto');

const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const backupDir = path.join(dataDir, 'backups');
const dbPath = path.join(dataDir, 'bumdesa.db');

if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

console.log('[Clean Dummy Data] Membuka database di:', dbPath);
const db = new DatabaseSync(dbPath);

// 1. Checkpoint WAL
db.exec('PRAGMA wal_checkpoint(TRUNCATE);');

// 2. Buat Safety Backup (.db dan .json)
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

const backupDbName = `safety-pre-clear-dummy-${timestamp}.db`;
const backupJsonName = `safety-pre-clear-dummy-${timestamp}.json`;
const backupDbPath = path.join(backupDir, backupDbName);
const backupJsonPath = path.join(backupDir, backupJsonName);

console.log('[Clean Dummy Data] Membuat Safety Backup sebelum pembersihan...');
fs.copyFileSync(dbPath, backupDbPath);

// Dump JSON
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
const dumpData = {};
let totalRowsDumped = 0;
for (const t of tables) {
  const rows = db.prepare(`SELECT * FROM [${t.name}]`).all();
  dumpData[t.name] = rows;
  totalRowsDumped += rows.length;
}

const jsonPayload = {
  system: 'Sistem Manajemen BUMDesa V1.0',
  description: 'Safety Backup Otomatis Sebelum Pembersihan Seluruh Data Dummy',
  createdAt: now.toISOString(),
  totalTables: tables.length,
  totalRows: totalRowsDumped,
  data: dumpData
};
fs.writeFileSync(backupJsonPath, JSON.stringify(jsonPayload, null, 2), 'utf-8');

// Update metadata.json
const metaPath = path.join(backupDir, 'metadata.json');
let meta = {};
if (fs.existsSync(metaPath)) {
  try {
    meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  } catch (_) {}
}
meta[backupDbName] = {
  filename: backupDbName,
  type: 'sqlite',
  note: 'Safety Backup Otomatis Sebelum Hapus Data Dummy',
  author: 'Sistem Pengaman BUMDesa',
  createdAt: now.toISOString(),
  size: fs.statSync(backupDbPath).size
};
meta[backupJsonName] = {
  filename: backupJsonName,
  type: 'json',
  note: 'Safety Backup JSON Sebelum Hapus Data Dummy',
  author: 'Sistem Pengaman BUMDesa',
  createdAt: now.toISOString(),
  size: fs.statSync(backupJsonPath).size
};
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');

console.log('[Clean Dummy Data] Safety Backup berhasil dibuat:');
console.log(' - File DB  :', backupDbName, `(${fs.statSync(backupDbPath).size} bytes)`);
console.log(' - File JSON:', backupJsonName, `(${fs.statSync(backupJsonPath).size} bytes)`);

// 3. Eksekusi Pembersihan Data Dummy
console.log('[Clean Dummy Data] Memulai pembersihan data transaksi dummy...');

function safeDelete(tableName) {
  try {
    db.exec(`DELETE FROM [${tableName}];`);
    console.log(` - Kosongkan tabel [${tableName}]`);
  } catch (err) {
    // Abaikan jika tabel tidak ada
  }
}

db.exec('PRAGMA foreign_keys = OFF;');

db.exec('BEGIN IMMEDIATE;');
try {
  // A. Hapus Transaksi & Data Pasar Desa Dummy
  safeDelete('payment_allocations');
  safeDelete('payments');
  safeDelete('market_charges');
  safeDelete('market_occupancies');
  safeDelete('market_unit_histories');
  safeDelete('merchants');

  // Reset 220 unit pasar ke status 'tersedia' (kosong, siap disewa)
  db.exec("UPDATE market_units SET status = 'tersedia';");
  console.log(' - Reset status 220 unit pasar menjadi: tersedia');

  // B. Hapus Program & Transaksi Ketahanan Pangan Dummy
  safeDelete('livestock_events');
  safeDelete('livestock_batches');
  safeDelete('fish_batches');
  safeDelete('crop_cycles');
  safeDelete('production_sales');
  safeDelete('inventory_movements');
  safeDelete('inventory_items');
  safeDelete('program_partners');
  safeDelete('food_programs');

  // C. Hapus Transaksi Jurnal Akuntansi, Laporan & CALK Dummy
  safeDelete('journal_lines');
  safeDelete('journal_entries');
  safeDelete('financial_reports');
  safeDelete('calk_note_values');
  safeDelete('calk_notes');
  safeDelete('budget_lines');
  safeDelete('budgets');
  safeDelete('cash_reconciliations');

  // Reset saldo seluruh kas & rekening bank ke 0
  db.exec('UPDATE cash_accounts SET current_balance = 0;');
  console.log(' - Reset saldo seluruh akun kas & rekening bank menjadi: Rp 0');

  // D. Hapus Surat Perjanjian SPK Pedagang Dummy
  safeDelete('legal_documents');

  // E. Hapus Persetujuan & Kunci Sinkronisasi Dummy
  safeDelete('approvals');
  safeDelete('sync_outbox');
  safeDelete('sync_conflicts');
  safeDelete('idempotency_keys');

  // F. Bersihkan Log Audit Lama & Tambahkan Log Bersih Pembersihan
  safeDelete('audit_logs');

  const auditId = uuidv4();
  const user = db.prepare("SELECT id FROM users WHERE username = 'admin' LIMIT 1").get();
  db.prepare(`
    INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (?, ?, 'CLEAN_DUMMY_DATA', 'system', 'bumdesa.db', 'Membersihkan seluruh data transaksi dummy (pasar, pangan, kas/bank, jurnal, dan laporan keuangan). Database kini siap untuk operasional riil.', '127.0.0.1')
  `).run(auditId, user ? user.id : null);

  db.exec('COMMIT;');
  console.log('[Clean Dummy Data] Berhasil mengosongkan seluruh data dummy.');
} catch (err) {
  db.exec('ROLLBACK;');
  console.error('[Clean Dummy Data] Gagal membersihkan data:', err);
  throw err;
} finally {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
}

// 4. Verifikasi Hasil Akhir
const remainingTables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
const summary = {};
for (const t of remainingTables) {
  const c = db.prepare(`SELECT count(*) as c FROM [${t.name}]`).get().c;
  if (c > 0) summary[t.name] = c;
}

console.log('\n[Clean Dummy Data] Verifikasi tabel yang tetap memiliki data (Master & Konfigurasi):');
console.log(JSON.stringify(summary, null, 2));

console.log('\nStatus Unit Pasar:');
const unitsSummary = db.prepare("SELECT status, count(*) as c FROM market_units GROUP BY status").all();
console.log(unitsSummary);

console.log('\nStatus Kas & Bank:');
const cashSummary = db.prepare("SELECT name, current_balance FROM cash_accounts").all();
console.log(cashSummary);

db.close();
console.log('\n[Clean Dummy Data] Selesai dengan sukses 100%!');

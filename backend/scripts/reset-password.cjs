// Reset password akun SIM-BUMDesa (perbaikan darurat bila tidak bisa login).
// Jalankan:  node backend/scripts/reset-password.cjs <username> <password-baru>
//         atau klik dua kali: reset-password.bat <username> <password-baru>
// Contoh:    reset-password.bat admin bumdesa123
// Password baru disimpan sebagai hash bcrypt dan akun diaktifkan kembali.
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
const bcrypt = require('bcryptjs');

const [, , username, newPassword] = process.argv;
if (!username || !newPassword) {
  console.error('Pemakaian: node reset-password.cjs <username> <password-baru>');
  console.error('Contoh:    node reset-password.cjs admin bumdesa123');
  process.exit(1);
}
if (newPassword.length < 8) {
  console.error('Password baru minimal 8 karakter.');
  process.exit(1);
}

const dbPath = path.resolve(__dirname, '../../data/bumdesa.db');
if (!fs.existsSync(dbPath)) {
  console.error('Database tidak ditemukan di:', dbPath);
  console.error('Pastikan skrip dijalankan dari folder repo SIM-BUMDesa.');
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
const user = db.prepare('SELECT id, username, full_name FROM users WHERE username = ?').get(username);
if (!user) {
  console.error(`Akun '${username}' tidak ditemukan di database.`);
  const all = db.prepare('SELECT username FROM users ORDER BY username').all();
  console.error('Akun yang tersedia:', all.map((u) => u.username).join(', ') || '(tidak ada)');
  db.close();
  process.exit(1);
}

const hash = bcrypt.hashSync(newPassword, 10);
db.prepare('UPDATE users SET password_hash = ?, is_active = 1 WHERE id = ?').run(hash, user.id);
db.close();

console.log(`Password akun '${username}' (${user.full_name}) berhasil direset.`);
console.log('Silakan login dengan password baru. Segera ganti lagi lewat menu Ganti Password bila perlu.');

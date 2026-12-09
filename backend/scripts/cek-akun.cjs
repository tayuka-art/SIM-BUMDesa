// Cek daftar akun login SIM-BUMDesa — TANPA menampilkan password.
// Jalankan:  node backend/scripts/cek-akun.cjs
//         atau klik dua kali: cek-akun.bat (di folder utama repo)
// Skrip ini hanya MEMBACA database. Aman dijalankan kapan saja.
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

const dbPath = path.resolve(__dirname, '../../data/bumdesa.db');
if (!fs.existsSync(dbPath)) {
  console.error('Database tidak ditemukan di:', dbPath);
  console.error('Pastikan skrip dijalankan dari folder repo SIM-BUMDesa.');
  process.exit(1);
}

const db = new DatabaseSync(dbPath, { readOnly: true });
let users;
try {
  users = db.prepare(`
    SELECT u.username, u.full_name AS fullName, u.is_active AS isActive,
           u.password_hash AS passwordHash, r.name AS role
    FROM users u
    LEFT JOIN user_roles ur ON ur.user_id = u.id
    LEFT JOIN roles r ON r.id = ur.role_id
    ORDER BY u.username
  `).all();
} catch (err) {
  console.error('Gagal membaca tabel users:', err.message);
  process.exit(1);
}
db.close();

if (users.length === 0) {
  console.log('Tidak ada akun pengguna di database.');
  console.log('Jalankan server sekali agar seed membuat 6 akun demo, atau periksa file database yang dipakai.');
  process.exit(0);
}

console.log('Akun login di database:');
console.log('------------------------------------------------------------');
for (const u of users) {
  const h = String(u.passwordHash || '');
  let status;
  if (!h) status = 'KOSONG (tidak bisa login)';
  else if (h.startsWith('$2a$') || h.startsWith('$2b$') || h.startsWith('$2y$')) status = 'hash bcrypt (aman)';
  else if (h === 'bumdesa123') status = 'plaintext bumdesa123 (akan di-hash otomatis saat server jalan)';
  else status = 'plaintext LAIN (bukan bumdesa123 — login dengan bumdesa123 PASTI gagal)';
  console.log(
    `- ${u.username.padEnd(16)} | ${(u.fullName || '').padEnd(24)} | peran: ${(u.role || '-').padEnd(14)} | ${u.isActive ? 'AKTIF ' : 'NONAKTIF'} | password: ${status}`
  );
}
console.log('------------------------------------------------------------');
console.log('Bila password menunjukkan "plaintext LAIN" atau "KOSONG",');
console.log('reset dengan:  reset-password.bat <username> <password-baru>');
console.log('Contoh:        reset-password.bat admin bumdesa123');

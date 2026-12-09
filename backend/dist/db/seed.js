"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMigrationsAndSeed = runMigrationsAndSeed;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const uuid_1 = require("uuid");
const database_1 = __importStar(require("./database"));
function runMigrationsAndSeed(force = false) {
    console.log('[Database] Membaca dan menjalankan schema.sql...');
    let schemaPath = node_path_1.default.join(__dirname, 'schema.sql');
    if (!node_fs_1.default.existsSync(schemaPath)) {
        schemaPath = node_path_1.default.resolve(__dirname, '../../src/db/schema.sql');
    }
    if (!node_fs_1.default.existsSync(schemaPath)) {
        schemaPath = node_path_1.default.resolve(process.cwd(), 'backend/src/db/schema.sql');
    }
    const schemaSql = node_fs_1.default.readFileSync(schemaPath, 'utf-8');
    const shouldForce = force || process.argv.includes('--force') || process.argv.includes('--reseed');
    if (shouldForce) {
        console.log('[Database] Mode --force/--reseed aktif: Membersihkan data lama untuk penyelarasan standar regulasi...');
        database_1.default.exec(`
      PRAGMA foreign_keys = OFF;
      DROP TABLE IF EXISTS legal_documents;
      DROP TABLE IF EXISTS letter_templates;
      DROP TABLE IF EXISTS audit_logs;
      DROP TABLE IF EXISTS sync_queue;
      DROP TABLE IF EXISTS sync_conflicts;
      DROP TABLE IF EXISTS idempotency_keys;
      DROP TABLE IF EXISTS calk_note_values;
      DROP TABLE IF EXISTS calk_notes;
      DROP TABLE IF EXISTS financial_reports;
      DROP TABLE IF EXISTS journal_templates;
      DROP TABLE IF EXISTS journal_lines;
      DROP TABLE IF EXISTS journal_entries;
      DROP TABLE IF EXISTS budget_items;
      DROP TABLE IF EXISTS cash_reconciliations;
      DROP TABLE IF EXISTS cash_accounts;
      DROP TABLE IF EXISTS chart_of_accounts;
      DROP TABLE IF EXISTS accounting_periods;
      DROP TABLE IF EXISTS production_sales;
      DROP TABLE IF EXISTS crop_events;
      DROP TABLE IF EXISTS crop_cycles;
      DROP TABLE IF EXISTS fish_events;
      DROP TABLE IF EXISTS fish_batches;
      DROP TABLE IF EXISTS livestock_events;
      DROP TABLE IF EXISTS livestock_batches;
      DROP TABLE IF EXISTS stock_movements;
      DROP TABLE IF EXISTS inventory_items;
      DROP TABLE IF EXISTS program_partners;
      DROP TABLE IF EXISTS food_programs;
      DROP TABLE IF EXISTS payment_allocations;
      DROP TABLE IF EXISTS payments;
      DROP TABLE IF EXISTS market_charges;
      DROP TABLE IF EXISTS market_occupancies;
      DROP TABLE IF EXISTS charge_types;
      DROP TABLE IF EXISTS market_units;
      DROP TABLE IF EXISTS market_zones;
      DROP TABLE IF EXISTS merchants;
      DROP TABLE IF EXISTS user_roles;
      DROP TABLE IF EXISTS roles;
      DROP TABLE IF EXISTS users;
      DROP TABLE IF EXISTS business_units;
      DROP TABLE IF EXISTS organizations;
      PRAGMA foreign_keys = ON;
    `);
    }
    database_1.default.exec(schemaSql);
    // Jaring pengaman: kolom pejabat/logo/tema organisasi wajib ada di DB
    // hasil seed. Dulu kolom-kolom ini hanya ditambah ALTER TABLE di
    // database.ts saat import modul — yaitu SEBELUM seed me-drop dan
    // membuat ulang tabel dari schema.sql — sehingga DB baru hasil seed
    // kehilangannya dan GET /api/organization sempat 500. Kolom kini
    // sudah ada di schema.sql di atas; ALTER di bawah ini idempotent
    // (gagal diam-diam bila kolom sudah ada) dan menjaga DB lama yang
    // dibuat dari schema.sql versi lama.
    const orgAlterColumns = [
        ['logo_bumdes_url', 'TEXT'],
        ['logo_desa_url', 'TEXT'],
        ['theme_color', "TEXT DEFAULT 'emerald'"],
        ['theme_mode', "TEXT DEFAULT 'light'"],
        ['leader_name', "TEXT DEFAULT 'H. Rahmat Hidayat'"],
        ['director_name', "TEXT DEFAULT 'H. Rahmat Hidayat'"],
        ['director_title', "TEXT DEFAULT 'Direktur BUMDesa'"],
        ['director_nik', "TEXT DEFAULT '3302151208850001'"],
        ['director_phone', "TEXT DEFAULT '0812-3456-7890'"],
        ['director_sk', "TEXT DEFAULT 'SK Kepala Desa No. 04/2021'"],
        ['secretary_name', "TEXT DEFAULT 'Bambang Sutrisno, S.Kom.'"],
        ['secretary_title', "TEXT DEFAULT 'Sekretaris BUMDesa'"],
        ['secretary_nik', "TEXT DEFAULT '3302151406880003'"],
        ['secretary_phone', "TEXT DEFAULT '0813-9876-5432'"],
        ['treasurer_name', "TEXT DEFAULT 'Siti Nurhaliza, S.Ak.'"],
        ['treasurer_title', "TEXT DEFAULT 'Bendahara / Akuntan BUMDesa'"],
        ['treasurer_nik', "TEXT DEFAULT '3302152504920002'"],
        ['treasurer_phone', "TEXT DEFAULT '0857-1122-3344'"],
        ['treasurer_reg_no', "TEXT DEFAULT 'Register Akuntan Desa No. 8921/BUMDES/2022'"],
        ['advisor_name', "TEXT DEFAULT 'H. Ahmad Supriyanto, S.Sos.'"],
        ['advisor_title', "TEXT DEFAULT 'Penasihat (Kepala Desa)'"],
        ['supervisor_name', "TEXT DEFAULT 'Drs. H. Mulyono'"],
        ['supervisor_title', "TEXT DEFAULT 'Ketua Badan Pengawas'"],
    ];
    for (const [col, def] of orgAlterColumns) {
        try {
            database_1.default.exec(`ALTER TABLE organizations ADD COLUMN ${col} ${def};`);
        }
        catch (_) {
            // Kolom sudah ada — bukan error.
        }
    }
    // PERBAIKAN KEAMANAN: migrasi password plaintext lama ke hash bcrypt.
    // Database lama menyimpan 'bumdesa123' apa adanya di kolom password_hash.
    // Saat server pertama kali jalan setelah perbaikan ini, setiap password
    // yang belum berbentuk hash bcrypt langsung di-hash di tempat, tanpa
    // mengubah password pengguna (password lama tetap berlaku, kini ter-hash).
    try {
        const usersWithPlainPassword = database_1.query.all('SELECT id, password_hash FROM users');
        let migrated = 0;
        for (const u of usersWithPlainPassword) {
            const h = String(u.password_hash || '');
            if (h && !h.startsWith('$2a$') && !h.startsWith('$2b$') && !h.startsWith('$2y$')) {
                database_1.query.run('UPDATE users SET password_hash = ? WHERE id = ?', [bcryptjs_1.default.hashSync(h, 10), u.id]);
                migrated++;
            }
        }
        if (migrated > 0) {
            console.log(`[Database] Migrasi keamanan: ${migrated} password plaintext diubah menjadi hash bcrypt.`);
        }
    }
    catch (err) {
        console.error('[Database] Migrasi password gagal (login tetap memakai bcrypt):', err);
    }
    // Periksa apakah data organisasi sudah ada
    const existingOrg = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    if (existingOrg && !shouldForce) {
        console.log('[Database] Data organisasi sudah ada, melewati seeding awal.');
        return;
    }
    console.log('[Database] Memulai seeding data Sistem Manajemen BUMDesa V1.0...');
    database_1.query.transaction(() => {
        // 1. Organisasi
        const orgId = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO organizations (id, name, organization_code, village_name, district_name, regency_name, province_name, legal_identity_number, address, phone, email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
            orgId,
            'BUMDesa "Maju Bersama Sejahtera"',
            'BUMD-SKM-2021',
            'Sukamaju',
            'Karangmulya',
            'Banyumas',
            'Jawa Tengah',
            'AHU-00142.AH.02.01.TAHUN 2021',
            'Jl. Raya Sukamaju No. 12, Kompleks Balai Desa Sukamaju',
            '0281-789012',
            'kontak@sukamaju.bumdes.id'
        ]);
        // 2. Unit Usaha
        const buPasarId = (0, uuid_1.v4)();
        const buPanganId = (0, uuid_1.v4)();
        const buDagangId = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO business_units (id, organization_id, code, name, unit_type, description)
      VALUES 
      (?, ?, 'PASAR-01', 'Unit Pengelola Pasar Desa Sukamaju', 'pasar', 'Pengelolaan 220 kios, los, dan lapak pasar desa serta retribusi kebersihan'),
      (?, ?, 'PANGAN-01', 'Unit Ketahanan Pangan Terpadu', 'peternakan', 'Penggemukan kambing etawa, perikanan bioflok lele, dan pertanian organik kemitraan'),
      (?, ?, 'DAGANG-01', 'Unit Toko Sarana Produksi Desa (Saprodi)', 'perdagangan', 'Penyediaan pakan ternak, pupuk bersubsidi, dan sembako warga')
    `, [
            buPasarId, orgId,
            buPanganId, orgId,
            buDagangId, orgId
        ]);
        // 3. Roles
        const roles = [
            { id: 'role-admin', name: 'admin', display_name: 'Administrator IT', description: 'Pengaturan sistem, hak akses, backup dan integrasi' },
            { id: 'role-direktur', name: 'direktur', display_name: 'Direktur BUMDesa', description: 'Monitoring seluruh unit, persetujuan dan pengesahan laporan' },
            { id: 'role-bendahara', name: 'bendahara', display_name: 'Bendahara / Akuntan', description: 'Pencatatan jurnal, buku besar, kas, verifikasi laporan dan CALK' },
            { id: 'role-petugas-pasar', name: 'petugas_pasar', display_name: 'Petugas Lapangan Pasar', description: 'Input pedagang, denah pasar, pencatatan tagihan dan penerimaan sewa' },
            { id: 'role-pengelola-pangan', name: 'pengelola_pangan', display_name: 'Pengelola Ketahanan Pangan', description: 'Pencatatan ternak, pakan, mortalitas, siklus panen dan stok pakan' },
            { id: 'role-pengawas', name: 'pengawas', display_name: 'Badan Pengawas Desa', description: 'Pemeriksaan audit log, laporan keuangan dan kepatuhan' }
        ];
        for (const r of roles) {
            database_1.query.run(`INSERT INTO roles (id, name, display_name, description) VALUES (?, ?, ?, ?)`, [r.id, r.name, r.display_name, r.description]);
        }
        // 4. Users (Password default: 'bumdesa123')
        const users = [
            { id: (0, uuid_1.v4)(), username: 'admin', full_name: 'Bambang Sutrisno, S.Kom.', email: 'admin@sukamaju.bumdes.id', phone: '081234567890', role: 'role-admin', bu: null },
            { id: (0, uuid_1.v4)(), username: 'direktur', full_name: 'H. Rahmat Hidayat', email: 'direktur@sukamaju.bumdes.id', phone: '081234567891', role: 'role-direktur', bu: null },
            { id: (0, uuid_1.v4)(), username: 'bendahara', full_name: 'Siti Nurhaliza, S.Ak.', email: 'bendahara@sukamaju.bumdes.id', phone: '081234567892', role: 'role-bendahara', bu: null },
            { id: (0, uuid_1.v4)(), username: 'petugas_pasar', full_name: 'Joko Prasetyo', email: 'pasar@sukamaju.bumdes.id', phone: '081234567893', role: 'role-petugas-pasar', bu: buPasarId },
            { id: (0, uuid_1.v4)(), username: 'pengelola_pangan', full_name: 'Wayan Sukarta', email: 'pangan@sukamaju.bumdes.id', phone: '081234567894', role: 'role-pengelola-pangan', bu: buPanganId },
            { id: (0, uuid_1.v4)(), username: 'pengawas', full_name: 'Drs. Suparno, M.M.', email: 'pengawas@sukamaju.bumdes.id', phone: '081234567895', role: 'role-pengawas', bu: null },
        ];
        for (const u of users) {
            // PERBAIKAN KEAMANAN: password demo disimpan sebagai hash bcrypt,
            // bukan plaintext. Ganti password demo segera setelah instalasi
            // melalui menu Ganti Password (POST /api/auth/change-password).
            const passwordHash = bcryptjs_1.default.hashSync('bumdesa123', 10);
            database_1.query.run(`
        INSERT INTO users (id, organization_id, username, password_hash, full_name, email, phone)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [u.id, orgId, u.username, passwordHash, u.full_name, u.email, u.phone]);
            database_1.query.run(`
        INSERT INTO user_roles (id, user_id, role_id, business_unit_id)
        VALUES (?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), u.id, u.role, u.bu]);
        }
        // 5. Accounting Period 2026
        const periodId = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO accounting_periods (id, organization_id, name, start_date, end_date, is_closed)
      VALUES (?, ?, 'Tahun Buku 2026', '2026-01-01', '2026-12-31', 0)
    `, [periodId, orgId]);
        // 6. Chart of Accounts (COA) Standar BUMDesa & Ketahanan Pangan
        // Mengacu pada:
        // - PP No. 11/2021 tentang BUMDesa
        // - Permendesa PDTT No. 3/2021
        // - Pedoman Akuntansi BUMDesa (Kemendesa PDTT & BPKP berbasis SAK EMKM / SAK Entitas Privat)
        // - Kepmendesa PDTT No. 82/2022 tentang Ketahanan Pangan di Desa (20% Dana Desa)
        const coaList = [
            // ==========================================
            // 1. ASET (1.x.xx.xx)
            // ==========================================
            // 1.1 Aset Lancar
            { code: '1.1.01.01', name: 'Kas Kasir Unit Pasar Desa', type: 'aset', balance: 'debit', bu: buPasarId },
            { code: '1.1.01.02', name: 'Kas Operasional Unit Ketahanan Pangan', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.01.03', name: 'Kas Kecil Sekretariat BUMDesa', type: 'aset', balance: 'debit', bu: null },
            { code: '1.1.01.04', name: 'Bank BPD Jateng (Giro Operasional BUMDesa)', type: 'aset', balance: 'debit', bu: null },
            { code: '1.1.01.05', name: 'Bank BRI (Rekening Khusus Ketahanan Pangan)', type: 'aset', balance: 'debit', bu: buPanganId },
            // 1.1.02 Piutang Usaha
            { code: '1.1.02.01', name: 'Piutang Sewa Kios & Los Pasar', type: 'aset', balance: 'debit', bu: buPasarId },
            { code: '1.1.02.02', name: 'Piutang Retribusi Harian Lapak Pasar', type: 'aset', balance: 'debit', bu: buPasarId },
            { code: '1.1.02.03', name: 'Piutang Penjualan Hasil Ternak & Pangan', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.02.04', name: 'Penyisihan Penurunan Nilai Piutang', type: 'aset', balance: 'credit', bu: null },
            // 1.1.03 Persediaan
            { code: '1.1.03.01', name: 'Persediaan Pakan Ternak Konsentrat (Kambing)', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.03.02', name: 'Persediaan Pakan Pelet Ikan Bioflok', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.03.03', name: 'Persediaan Pupuk Kompos & Sarana Tani', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.03.04', name: 'Persediaan Obat-obatan & Vaksin Ternak/Ikan', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.03.05', name: 'Persediaan Beras & Hasil Panen Pangan Siap Jual', type: 'aset', balance: 'debit', bu: buPanganId },
            // 1.1.04 Aset Biologis Lancar (Ketahanan Pangan Siap Panen / Penggemukan)
            { code: '1.1.04.01', name: 'Aset Biologis Lancar - Kambing Penggemukan Siap Jual', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.04.02', name: 'Aset Biologis Lancar - Ikan Lele & Nila Siap Panen', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.1.04.03', name: 'Aset Biologis Lancar - Tanaman Padi Siap Panen', type: 'aset', balance: 'debit', bu: buPanganId },
            // 1.1.05 Uang Muka & Biaya Dibayar di Muka
            { code: '1.1.05.01', name: 'Uang Muka Operasional & Sewa Lahan Dibayar di Muka', type: 'aset', balance: 'debit', bu: null },
            // 1.2 Aset Tetap
            { code: '1.2.01.01', name: 'Tanah Bangunan BUMDesa & Sentra Pangan', type: 'aset', balance: 'debit', bu: null },
            { code: '1.2.01.02', name: 'Bangunan Gedung Kios, Los & Sarana Pasar', type: 'aset', balance: 'debit', bu: buPasarId },
            { code: '1.2.01.03', name: 'Bangunan Fasilitas Kandang Kambing Terpadu', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.2.01.04', name: 'Sarana Kolam Terpal Bioflok & Instalasi Aerasi', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.2.01.05', name: 'Mesin & Peralatan Chopper Pakan / Traktor Tani', type: 'aset', balance: 'debit', bu: buPanganId },
            { code: '1.2.01.06', name: 'Kendaraan Angkutan Niaga Roda Tiga', type: 'aset', balance: 'debit', bu: null },
            { code: '1.2.01.07', name: 'Peralatan Kantor, Komputer & Terminal PWA', type: 'aset', balance: 'debit', bu: null },
            // 1.2.02 Akumulasi Penyusutan Aset Tetap
            { code: '1.2.02.01', name: 'Akumulasi Penyusutan Bangunan Gedung Pasar', type: 'aset', balance: 'credit', bu: buPasarId },
            { code: '1.2.02.02', name: 'Akumulasi Penyusutan Bangunan Kandang Kambing', type: 'aset', balance: 'credit', bu: buPanganId },
            { code: '1.2.02.03', name: 'Akumulasi Penyusutan Sarana Kolam Bioflok', type: 'aset', balance: 'credit', bu: buPanganId },
            { code: '1.2.02.04', name: 'Akumulasi Penyusutan Mesin, Alat & Kendaraan', type: 'aset', balance: 'credit', bu: null },
            // 1.3 Aset Biologis Tidak Lancar
            { code: '1.3.01.01', name: 'Aset Biologis Tidak Lancar - Indukan Ternak Kambing Pembiakan', type: 'aset', balance: 'debit', bu: buPanganId },
            // ==========================================
            // 2. KEWAJIBAN (2.x.xx.xx)
            // ==========================================
            // 2.1 Kewajiban Jangka Pendek
            { code: '2.1.01.01', name: 'Utang Usaha Pengadaan Pakan & Bibit Pangan', type: 'kewajiban', balance: 'credit', bu: buPanganId },
            { code: '2.1.01.02', name: 'Pendapatan Sewa Kios & Los Diterima di Muka', type: 'kewajiban', balance: 'credit', bu: buPasarId },
            { code: '2.1.01.03', name: 'Utang Bagi Hasil Mitra Kelompok Peternak/Tani', type: 'kewajiban', balance: 'credit', bu: buPanganId },
            { code: '2.1.01.04', name: 'Utang Beban Operasional, Listrik & Kebersihan Pasar', type: 'kewajiban', balance: 'credit', bu: buPasarId },
            { code: '2.1.01.05', name: 'Utang Pajak (PPh / PPN) BUMDesa', type: 'kewajiban', balance: 'credit', bu: null },
            // 2.2 Kewajiban Jangka Panjang
            { code: '2.2.01.01', name: 'Utang Jangka Panjang Bank / Lembaga Keuangan', type: 'kewajiban', balance: 'credit', bu: null },
            // ==========================================
            // 3. EKUITAS (3.x.xx.xx)
            // ==========================================
            // 3.1 Ekuitas BUMDesa
            { code: '3.1.01.01', name: 'Penyertaan Modal Desa (APBDes Awal)', type: 'ekuitas', balance: 'credit', bu: null },
            { code: '3.1.01.02', name: 'Penyertaan Modal Desa - Khusus Ketahanan Pangan (20% Dana Desa)', type: 'ekuitas', balance: 'credit', bu: buPanganId },
            { code: '3.1.01.03', name: 'Penyertaan Modal Masyarakat Desa', type: 'ekuitas', balance: 'credit', bu: null },
            { code: '3.1.02.01', name: 'Cadangan Umum BUMDesa', type: 'ekuitas', balance: 'credit', bu: null },
            { code: '3.1.02.02', name: 'Saldo Laba Ditahan Periode Lalu', type: 'ekuitas', balance: 'credit', bu: null },
            { code: '3.1.03.01', name: 'Laba (Rugi) Bersih Periode Berjalan', type: 'ekuitas', balance: 'credit', bu: null },
            // ==========================================
            // 4. PENDAPATAN (4.x.xx.xx)
            // ==========================================
            // 4.1 Pendapatan Usaha Pasar Desa
            { code: '4.1.01.01', name: 'Pendapatan Sewa Kios Pasar (Bulanan/Tahunan)', type: 'pendapatan', balance: 'credit', bu: buPasarId },
            { code: '4.1.01.02', name: 'Pendapatan Sewa Los Pasar (Bulanan/Tahunan)', type: 'pendapatan', balance: 'credit', bu: buPasarId },
            { code: '4.1.01.03', name: 'Pendapatan Retribusi Harian Karcis Lapak Pasar', type: 'pendapatan', balance: 'credit', bu: buPasarId },
            { code: '4.1.01.04', name: 'Pendapatan Iuran Kebersihan & Pengelolaan Sampah', type: 'pendapatan', balance: 'credit', bu: buPasarId },
            { code: '4.1.01.05', name: 'Pendapatan Pemakaian Daya Listrik & Air Pasar', type: 'pendapatan', balance: 'credit', bu: buPasarId },
            // 4.2 Pendapatan Usaha Ketahanan Pangan
            { code: '4.2.01.01', name: 'Pendapatan Penjualan Ternak Kambing Hidup', type: 'pendapatan', balance: 'credit', bu: buPanganId },
            { code: '4.2.01.02', name: 'Pendapatan Penjualan Ikan Segar (Lele & Nila)', type: 'pendapatan', balance: 'credit', bu: buPanganId },
            { code: '4.2.01.03', name: 'Pendapatan Penjualan Beras Organik & Pangan Nabati', type: 'pendapatan', balance: 'credit', bu: buPanganId },
            { code: '4.2.01.04', name: 'Pendapatan Penjualan Pupuk Kompos Olahan Kandang', type: 'pendapatan', balance: 'credit', bu: buPanganId },
            { code: '4.2.01.05', name: 'Bagi Hasil Usaha Kemitraan Kelompok Peternak/Tani', type: 'pendapatan', balance: 'credit', bu: buPanganId },
            { code: '4.2.01.06', name: 'Pendapatan Penyesuaian Nilai Wajar Aset Biologis (Kelahiran/Bobot)', type: 'pendapatan', balance: 'credit', bu: buPanganId },
            // 4.3 Pendapatan Lain-lain
            { code: '4.3.01.01', name: 'Pendapatan Bunga Bank & Jasa Giro', type: 'pendapatan', balance: 'credit', bu: null },
            // ==========================================
            // 5. BEBAN (5.x.xx.xx)
            // ==========================================
            // 5.1 Beban Operasional Unit Pasar Desa
            { code: '5.1.01.01', name: 'Beban Kebersihan & Pengangkutan Sampah Pasar', type: 'beban', balance: 'debit', bu: buPasarId },
            { code: '5.1.01.02', name: 'Beban Penerangan Listrik & Air Pasar', type: 'beban', balance: 'debit', bu: buPasarId },
            { code: '5.1.01.03', name: 'Beban Keamanan & Ketertiban Pasar Desa', type: 'beban', balance: 'debit', bu: buPasarId },
            { code: '5.1.01.04', name: 'Beban Pemeliharaan Fisik Kios, Los & Drainase Pasar', type: 'beban', balance: 'debit', bu: buPasarId },
            { code: '5.1.01.05', name: 'Beban Karcis, Administrasi & Operasional Lapangan Pasar', type: 'beban', balance: 'debit', bu: buPasarId },
            // 5.2 Beban Operasional Unit Ketahanan Pangan
            { code: '5.2.01.01', name: 'Beban Pakan Konsentrat & Rumput Fermentasi Kambing', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.02', name: 'Beban Pakan Pelet Apung Kolam Bioflok Lele/Nila', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.03', name: 'Beban Vaksinasi, Vitamin & Obat-obatan Hewan/Ikan', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.04', name: 'Beban Pupuk Organik, Obat Tani & Benih Padi', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.05', name: 'Beban Listrik Aerasi Bioflok & Pompa Kandang', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.06', name: 'Beban Pemeliharaan Kandang, Kolam & Alat Mesin Tani', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.07', name: 'Beban Upah Tenaga Kerja Lapangan Ketahanan Pangan', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.2.01.08', name: 'Beban Mortalitas (Kematian Ternak/Ikan)', type: 'beban', balance: 'debit', bu: buPanganId },
            // 5.3 Beban Administrasi dan Umum
            { code: '5.3.01.01', name: 'Honorarium Pengurus BUMDesa (Direktur, Sekretaris, Bendahara)', type: 'beban', balance: 'debit', bu: null },
            { code: '5.3.01.02', name: 'Honorarium Badan Pengawas BUMDesa', type: 'beban', balance: 'debit', bu: null },
            { code: '5.3.01.03', name: 'Beban Alat Tulis Kantor, Internet & Administrasi PWA', type: 'beban', balance: 'debit', bu: null },
            { code: '5.3.01.04', name: 'Beban Musyawarah Desa & Laporan Pertanggungjawaban', type: 'beban', balance: 'debit', bu: null },
            { code: '5.3.01.05', name: 'Beban Administrasi Bank & Buku Cek/Giro', type: 'beban', balance: 'debit', bu: null },
            // 5.4 Beban Penyusutan dan Amortisasi
            { code: '5.4.01.01', name: 'Beban Penyusutan Bangunan Gedung Kios & Los Pasar', type: 'beban', balance: 'debit', bu: buPasarId },
            { code: '5.4.01.02', name: 'Beban Penyusutan Bangunan Kandang Kambing Terpadu', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.4.01.03', name: 'Beban Penyusutan Fasilitas Kolam Bioflok', type: 'beban', balance: 'debit', bu: buPanganId },
            { code: '5.4.01.04', name: 'Beban Penyusutan Mesin Chopper, Traktor & Kendaraan', type: 'beban', balance: 'debit', bu: null }
        ];
        const coaMap = new Map();
        for (const c of coaList) {
            const coaId = (0, uuid_1.v4)();
            coaMap.set(c.code, coaId);
            database_1.query.run(`
        INSERT INTO chart_of_accounts (id, organization_id, business_unit_id, account_code, account_name, account_type, normal_balance)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [coaId, orgId, c.bu || null, c.code, c.name, c.type, c.balance]);
        }
        // 7. Cash Accounts
        const cashPasarAcc = coaMap.get('1.1.01.01');
        const cashPanganAcc = coaMap.get('1.1.01.02');
        const bankBumdesAcc = coaMap.get('1.1.01.04');
        database_1.query.run(`
      INSERT INTO cash_accounts (id, business_unit_id, account_id, name, account_number, bank_name, current_balance)
      VALUES 
      (?, ?, ?, 'Kas Harian Unit Pasar Desa', 'KAS-PSR-01', 'Kas Tunai Kantor Pasar', 94000000),
      (?, ?, ?, 'Kas Operasional Unit Ketahanan Pangan', 'KAS-PNG-01', 'Kas Tunai Lapangan Pangan', 8800000),
      (?, ?, ?, 'Rekening Giro BPD Bank BUMDesa', '102-938-4721', 'Bank Pembangunan Daerah Jateng', 250000000)
    `, [
            (0, uuid_1.v4)(), buPasarId, cashPasarAcc,
            (0, uuid_1.v4)(), buPanganId, cashPanganAcc,
            (0, uuid_1.v4)(), buPasarId, bankBumdesAcc
        ]);
        // 8. Market Charge Types
        const ctSewa = (0, uuid_1.v4)();
        const ctKebersihan = (0, uuid_1.v4)();
        const ctRetribusi = (0, uuid_1.v4)();
        const ctListrik = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO charge_types (id, code, name, default_amount, category)
      VALUES 
      (?, 'SEWA-BULANAN', 'Sewa Kios/Los Bulanan', 250000, 'sewa'),
      (?, 'KEBERSIHAN', 'Iuran Pengelolaan Sampah & Kebersihan', 30000, 'retribusi'),
      (?, 'RETRIBUSI-HARIAN', 'Retribusi Harian Karcis Pasar', 5000, 'retribusi'),
      (?, 'LISTRIK-AIR', 'Biaya Pemakaian Daya Listrik & Air', 50000, 'utilitas')
    `, [ctSewa, ctKebersihan, ctRetribusi, ctListrik]);
        // 9. Market Zones (4 Zones: Kuliner, Pakaian/Kering, Daging/Ikan, Sayur/Buah)
        const zones = [
            { id: (0, uuid_1.v4)(), code: 'ZONA-A', name: 'Zona Kios Kuliner & Sembako', desc: 'Kios permanen berpenutup rolling door di koridor depan', color: '#10b981' },
            { id: (0, uuid_1.v4)(), code: 'ZONA-B', name: 'Zona Los Pakaian & Klontong', desc: 'Los beratap semi-tertutup dengan sekat partisi kayu', color: '#3b82f6' },
            { id: (0, uuid_1.v4)(), code: 'ZONA-C', name: 'Zona Los Basah Daging & Ikan', desc: 'Meja keramik berlantai drainase air khusus', color: '#f59e0b' },
            { id: (0, uuid_1.v4)(), code: 'ZONA-D', name: 'Zona Lapak Sayur & Buah Terbuka', desc: 'Lapak meja terbuka untuk pedagang hasil kebun harian', color: '#8b5cf6' }
        ];
        for (const z of zones) {
            database_1.query.run(`
        INSERT INTO market_zones (id, business_unit_id, zone_code, name, description, color_code)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [z.id, buPasarId, z.code, z.name, z.desc, z.color]);
        }
        // 10. Market Units (220 units across 4 zones with 2D grid coordinates for Interactive SVG Map)
        // Zona A: 40 Kios (K-001 - K-040)
        // Zona B: 60 Los (L-001 - L-060)
        // Zona C: 50 Los Basah (LB-001 - LB-050)
        // Zona D: 70 Lapak (LP-001 - LP-070)
        const marketUnits = [];
        // Helper to generate units
        const addUnits = (zoneId, prefix, count, type, area, monthly, daily, startX, startY, cols) => {
            for (let i = 1; i <= count; i++) {
                const numStr = i.toString().padStart(3, '0');
                const code = `${prefix}-${numStr}`;
                const col = (i - 1) % cols;
                const row = Math.floor((i - 1) / cols);
                const x = startX + col * 75;
                const y = startY + row * 55;
                // Tentukan status acak terstruktur: kebanyakan 'terisi', beberapa 'menunggak', 'tersedia', 'pemeliharaan'
                let status = 'terisi';
                if (i % 12 === 0)
                    status = 'menunggak';
                else if (i % 9 === 0)
                    status = 'tersedia';
                else if (i === 17 || i === 44)
                    status = 'pemeliharaan';
                const unitId = (0, uuid_1.v4)();
                marketUnits.push({
                    id: unitId,
                    zoneId,
                    code,
                    type,
                    area,
                    daily,
                    monthly,
                    annual: monthly * 11, // diskon 1 bulan jika tahunan
                    status,
                    x,
                    y,
                    w: type === 'kios' ? 68 : type === 'los' ? 64 : 58,
                    h: 46
                });
                database_1.query.run(`
          INSERT INTO market_units (id, zone_id, business_unit_id, unit_code, unit_type, area_m2, daily_rate, monthly_rate, annual_rate, status, coord_x, coord_y, width, height)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [unitId, zoneId, buPasarId, code, type, area, daily, monthly, monthly * 11, status, x, y, type === 'kios' ? 68 : type === 'los' ? 64 : 58, 46]);
            }
        };
        // Zona A: 40 Kios
        addUnits(zones[0].id, 'K', 40, 'kios', 12, 350000, 15000, 40, 60, 8);
        // Zona B: 60 Los
        addUnits(zones[1].id, 'L', 60, 'los', 8, 200000, 10000, 40, 360, 10);
        // Zona C: 50 Los Basah
        addUnits(zones[2].id, 'LB', 50, 'los', 6, 180000, 8000, 40, 720, 10);
        // Zona D: 70 Lapak
        addUnits(zones[3].id, 'LP', 70, 'lapak', 4, 100000, 5000, 40, 1020, 10);
        // 11. Merchants (65 Pedagang Realistis)
        const merchantNames = [
            'Ibu Hj. Aminah (Warung Nasi Berkah)', 'Bpk. Slamet Riyadi (Sembako Lancar)', 'Ibu Kartini (Toko Busana Muslimah)',
            'Bpk. Supriyono (Elektronik & Servis)', 'Bpk. Ahmad Fauzi (Ayam Potong Segar)', 'Ibu Siti Munawaroh (Ikan Laut & Tawar)',
            'Ibu Warsiti (Sayuran Segar Desa)', 'Bpk. Wagiman (Kelapa Parut & Santan)', 'Ibu Endang Suryani (Jajanan Pasar Tradisional)',
            'Bpk. Dedi Kusnadi (Toko Sandal & Sepatu)', 'Ibu Sri Rejeki (Bumbu Dapur Basah)', 'Bpk. Yanto Handoko (Daging Sapi Murni)',
            'Ibu Ningsih (Buah-buahan Manis)', 'Bpk. Basuki Rahmat (Kopi & Jamu Seduh)', 'Ibu Juminten (Tempe Tahu Asli)',
            'Bpk. Tarsono (Perabot Plastik)', 'Ibu Mardiyah (Kue Basah & Kerupuk)', 'Bpk. Rudi Hermawan (Alat Pertanian Ringan)',
            'Ibu Siti Fatimah (Pakaian Anak & Bayi)', 'Bpk. Gunawan (Tukang Jamu & Obat Herbal)'
        ];
        const merchantIds = [];
        for (let i = 0; i < merchantNames.length; i++) {
            const mId = (0, uuid_1.v4)();
            merchantIds.push(mId);
            const code = `PED-${(i + 1).toString().padStart(4, '0')}`;
            const nik = `330219${(1000000000 + i * 137).toString().slice(0, 10)}`;
            database_1.query.run(`
        INSERT INTO merchants (id, organization_id, merchant_code, full_name, nik, phone, address, business_type, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'aktif')
      `, [mId, orgId, code, merchantNames[i], nik, `081329${i}4819`, `RT 0${(i % 5) + 1}/RW 02 Sukamaju`, 'kuliner_sembako']);
        }
        // 12. Occupancies, Charges, and Payments for occupied units
        let mIdx = 0;
        const occupiedUnits = marketUnits.filter(u => u.status === 'terisi' || u.status === 'menunggak');
        for (const unit of occupiedUnits) {
            const merchantId = merchantIds[mIdx % merchantIds.length];
            mIdx++;
            const occId = (0, uuid_1.v4)();
            const agrNum = `SPK/PSR/${unit.code}/2026`;
            database_1.query.run(`
        INSERT INTO market_occupancies (id, market_unit_id, merchant_id, start_date, end_date, billing_cycle, rate_agreed, status, agreement_number)
        VALUES (?, ?, ?, '2026-01-01', '2026-12-31', 'bulanan', ?, 'aktif', ?)
      `, [occId, unit.id, merchantId, unit.monthly, agrNum]);
            // Tagihan Bulan Oktober 2026
            const chargeId = (0, uuid_1.v4)();
            const isOverdue = unit.status === 'menunggak';
            const amountDue = unit.monthly + 30000; // sewa + kebersihan
            const amountPaid = isOverdue ? 0 : amountDue;
            const statusCharge = isOverdue ? 'overdue' : 'paid';
            database_1.query.run(`
        INSERT INTO market_charges (id, occupancy_id, merchant_id, market_unit_id, charge_type_id, description, amount_due, amount_paid, due_date, period_label, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, '2026-10-10', 'Oktober 2026', ?)
      `, [chargeId, occId, merchantId, unit.id, ctSewa, `Sewa & Kebersihan ${unit.code} Okt 2026`, amountDue, amountPaid, statusCharge]);
            // Jika lunas, catat payment
            if (!isOverdue) {
                const payId = (0, uuid_1.v4)();
                const payRef = `KWT-${unit.code}-202610`;
                database_1.query.run(`
          INSERT INTO payments (id, business_unit_id, merchant_id, payment_date, amount, method, reference_number, notes)
          VALUES (?, ?, ?, '2026-10-05', ?, 'tunai', ?, ?)
        `, [payId, buPasarId, merchantId, amountDue, payRef, `Pembayaran sewa ${unit.code}`]);
                database_1.query.run(`
          INSERT INTO payment_allocations (id, payment_id, charge_id, amount)
          VALUES (?, ?, ?, ?)
        `, [(0, uuid_1.v4)(), payId, chargeId, amountDue]);
            }
        }
        // 13. Ketahanan Pangan: Program, Partners, Livestock Batches, Crops, Fish
        // Program 1: Peternakan Kambing Etawa
        const progKambing = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO food_programs (id, business_unit_id, code, name, program_type, description, budget_allocated, start_date, status)
      VALUES (?, ?, 'PROG-KMB-01', 'Sentra Penggemukan & Pembiakan Kambing Etawa', 'peternakan', 'Program ketahanan protein hewani desa sistem bagi hasil kelompok ternak', 75000000, '2026-02-01', 'aktif')
    `, [progKambing, buPanganId]);
        const partnerTernak = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO program_partners (id, program_id, partner_name, leader_name, contact_phone, member_count, village_rt_rw, initial_capital, profit_share_bumdes_percent)
      VALUES (?, ?, 'Kelompok Peternak Berkah Mendo', 'Bpk. Kasno Widodo', '085291827364', 12, 'RT 03/RW 04 Dusun Krajan', 50000000, 50)
    `, [partnerTernak, progKambing]);
        const batchKambing = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO livestock_batches (id, program_id, batch_code, livestock_type, initial_count, current_count, birth_count, death_count, sold_count, average_weight_kg, purchase_cost, notes)
      VALUES (?, ?, 'BATCH-KMB-26A', 'kambing_etawa', 40, 39, 4, 1, 4, 38.5, 48000000, 'Bibit indukan unggul Jawa Randu & PE')
    `, [batchKambing, progKambing]);
        // Log Ternak
        database_1.query.run(`
      INSERT INTO livestock_events (id, batch_id, event_date, event_type, count_change, weight_kg, cost_amount, description)
      VALUES 
      (?, ?, '2026-10-15', 'pakan', 0, 0, 1850000, 'Pemberian konsentrat protein 16% dan mineral blok 20 sak'),
      (?, ?, '2026-10-18', 'kesehatan_vaksin', 0, 0, 450000, 'Vaksinasi berkala dan vitamin B-kompleks seluruh indukan'),
      (?, ?, '2026-10-22', 'kelahiran', 2, 3.8, 0, 'Kelahiran 2 cempe sehat dari induk kode KMB-08')
    `, [
            (0, uuid_1.v4)(), batchKambing,
            (0, uuid_1.v4)(), batchKambing,
            (0, uuid_1.v4)(), batchKambing
        ]);
        // Program 2: Perikanan Kolam Bioflok Lele
        const progIkan = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO food_programs (id, business_unit_id, code, name, program_type, description, budget_allocated, start_date, status)
      VALUES (?, ?, 'PROG-LELE-01', 'Sentra Budidaya Bioflok Ikan Lele & Nila', 'perikanan', '8 kolam terpal bulat diameter 3m dengan sistem aerasi hemat energi', 35000000, '2026-03-01', 'aktif')
    `, [progIkan, buPanganId]);
        database_1.query.run(`
      INSERT INTO fish_batches (id, program_id, pond_identifier, species, fingerlings_stocked, current_estimate, feed_consumed_kg, stocking_date, harvest_estimated_date, status)
      VALUES 
      (?, ?, 'Kolam Terpal D3-01', 'Ikan Lele Mutiara', 4000, 3850, 240, '2026-08-10', '2026-11-05', 'pemeliharaan'),
      (?, ?, 'Kolam Terpal D3-02', 'Ikan Lele Sangkuriang', 4000, 3900, 280, '2026-08-15', '2026-11-10', 'pemeliharaan'),
      (?, ?, 'Kolam Bioflok D3-03', 'Ikan Nila Merah', 2500, 2420, 190, '2026-07-01', '2026-11-20', 'pemeliharaan')
    `, [
            (0, uuid_1.v4)(), progIkan,
            (0, uuid_1.v4)(), progIkan,
            (0, uuid_1.v4)(), progIkan
        ]);
        // Program 3: Pertanian Padi Organik
        const progTani = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO food_programs (id, business_unit_id, code, name, program_type, description, budget_allocated, start_date, status)
      VALUES (?, ?, 'PROG-PADI-01', 'Kemitraan Padi Organik Desa Sukamaju', 'pertanian', 'Pengelolaan 3 hektar sawah desa dengan pupuk kompos lokal', 40000000, '2026-01-15', 'panen')
    `, [progTani, buPanganId]);
        database_1.query.run(`
      INSERT INTO crop_cycles (id, program_id, cycle_code, crop_name, land_area_ha, planting_date, harvest_estimated_date, harvest_actual_date, expected_yield_kg, actual_yield_kg, cost_total, status)
      VALUES (?, ?, 'SIKLUS-MT1-26', 'Padi Ciherang Organik', 3.0, '2026-02-10', '2026-05-25', '2026-05-28', 15000, 16250, 28500000, 'selesai')
    `, [(0, uuid_1.v4)(), progTani]);
        // Inventory items
        database_1.query.run(`
      INSERT INTO inventory_items (id, business_unit_id, item_code, name, category, unit_of_measure, unit_cost, quantity_on_hand, minimum_stock)
      VALUES 
      (?, ?, 'STK-PKN-01', 'Pakan Konsentrat Kambing Super 50kg', 'pakan', 'sak', 195000, 45, 10),
      (?, ?, 'STK-IKN-01', 'Pelet Ikan Apung Hi-Pro-Vite 781-2 (30kg)', 'pakan', 'sak', 340000, 28, 5),
      (?, ?, 'STK-PPK-01', 'Pupuk Kompos Organik Hasil Fermentasi Desa', 'pupuk', 'karung', 25000, 120, 20),
      (?, ?, 'STK-BRS-01', 'Beras Putih Organik Sukamaju Kemasan 5kg', 'hasil_panen', 'kantong', 65000, 85, 15)
    `, [
            (0, uuid_1.v4)(), buPanganId,
            (0, uuid_1.v4)(), buPanganId,
            (0, uuid_1.v4)(), buPanganId,
            (0, uuid_1.v4)(), buPanganId
        ]);
        // Penjualan Hasil Produksi
        database_1.query.run(`
      INSERT INTO production_sales (id, business_unit_id, program_id, sale_date, buyer_name, item_description, quantity, unit_price, total_amount, payment_status, reference_number)
      VALUES 
      (?, ?, ?, '2026-10-12', 'Pedagang Ternak Pasar Hewan', 'Kambing Jantan Dewasa Bobot 42kg (3 ekor)', 3, 2800000, 8400000, 'lunas', 'SLS-KMB-202610-01'),
      (?, ?, ?, '2026-10-20', 'Warung Makan Pecel Lele Sejahtera', 'Ikan Lele Konsumsi Segar Size 8-10', 150, 24000, 3600000, 'lunas', 'SLS-LELE-202610-01')
    `, [
            (0, uuid_1.v4)(), buPanganId, progKambing,
            (0, uuid_1.v4)(), buPanganId, progIkan
        ]);
        // 14. Balanced Double-Entry Journal Entries (Posting Akuntansi)
        // Entry 1: Modal Awal Desa
        const j1 = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO journal_entries (id, organization_id, business_unit_id, accounting_period_id, journal_number, journal_date, description, status, source_type)
      VALUES (?, ?, ?, ?, 'JU-2026-001', '2026-01-02', 'Pencatatan Saldo Awal Penyertaan Modal APBDES dan Aset Pasar', 'posted', 'manual')
    `, [j1, orgId, buPasarId, periodId]);
        // Debit Kas Bank 250jt, Debit Gedung Pasar 200jt, Debit Kas Tunai 50jt = Credit Modal APBDES 500jt
        database_1.query.run(`
      INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
      VALUES 
      (?, ?, ?, 'Bank BPD Jateng (Giro Operasional BUMDesa)', 250000000, 0, ?),
      (?, ?, ?, 'Bangunan Gedung Kios, Los & Sarana Pasar', 200000000, 0, ?),
      (?, ?, ?, 'Kas Kasir Unit Pasar Desa', 50000000, 0, ?),
      (?, ?, ?, 'Penyertaan Modal Desa (APBDes Awal)', 0, 500000000, ?)
    `, [
            (0, uuid_1.v4)(), j1, coaMap.get('1.1.01.04'), buPasarId,
            (0, uuid_1.v4)(), j1, coaMap.get('1.2.01.02'), buPasarId,
            (0, uuid_1.v4)(), j1, coaMap.get('1.1.01.01'), buPasarId,
            (0, uuid_1.v4)(), j1, coaMap.get('3.1.01.01'), buPasarId
        ]);
        // Entry 2: Penerimaan Sewa Pasar Bulan Oktober 2026
        const j2 = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO journal_entries (id, organization_id, business_unit_id, accounting_period_id, journal_number, journal_date, description, status, source_type)
      VALUES (?, ?, ?, ?, 'JU-2026-018', '2026-10-25', 'Penerimaan Pendapatan Sewa Kios, Los & Retribusi Pasar Bulan Oktober', 'posted', 'pasar_pembayaran')
    `, [j2, orgId, buPasarId, periodId]);
        database_1.query.run(`
      INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
      VALUES 
      (?, ?, ?, 'Penerimaan Kas Kasir Unit Pasar Desa', 48500000, 0, ?),
      (?, ?, ?, 'Pendapatan Sewa Kios Pasar (Bulanan/Tahunan)', 0, 38500000, ?),
      (?, ?, ?, 'Pendapatan Iuran Kebersihan & Pengelolaan Sampah', 0, 10000000, ?)
    `, [
            (0, uuid_1.v4)(), j2, coaMap.get('1.1.01.01'), buPasarId,
            (0, uuid_1.v4)(), j2, coaMap.get('4.1.01.01'), buPasarId,
            (0, uuid_1.v4)(), j2, coaMap.get('4.1.01.04'), buPasarId
        ]);
        // Entry 3: Penjualan Ternak & Hasil Panen Ketahanan Pangan
        const j3 = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO journal_entries (id, organization_id, business_unit_id, accounting_period_id, journal_number, journal_date, description, status, source_type)
      VALUES (?, ?, ?, ?, 'JU-2026-019', '2026-10-26', 'Penerimaan Penjualan Ternak Kambing dan Hasil Perikanan Lele', 'posted', 'panen_penjualan')
    `, [j3, orgId, buPanganId, periodId]);
        database_1.query.run(`
      INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
      VALUES 
      (?, ?, ?, 'Kas Operasional Unit Ketahanan Pangan', 12000000, 0, ?),
      (?, ?, ?, 'Pendapatan Penjualan Ternak Kambing Hidup', 0, 8400000, ?),
      (?, ?, ?, 'Pendapatan Penjualan Ikan Segar (Lele & Nila)', 0, 3600000, ?)
    `, [
            (0, uuid_1.v4)(), j3, coaMap.get('1.1.01.02'), buPanganId,
            (0, uuid_1.v4)(), j3, coaMap.get('4.2.01.01'), buPanganId,
            (0, uuid_1.v4)(), j3, coaMap.get('4.2.01.02'), buPanganId
        ]);
        // Entry 4: Beban Operasional Pakan & Kebersihan
        const j4 = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO journal_entries (id, organization_id, business_unit_id, accounting_period_id, journal_number, journal_date, description, status, source_type)
      VALUES (?, ?, ?, ?, 'JU-2026-020', '2026-10-27', 'Pembayaran Beban Kebersihan Pasar dan Pengadaan Pakan Ternak', 'posted', 'manual')
    `, [j4, orgId, buPasarId, periodId]);
        database_1.query.run(`
      INSERT INTO journal_lines (id, journal_entry_id, account_id, description, debit, credit, business_unit_id)
      VALUES 
      (?, ?, ?, 'Beban Kebersihan & Pengangkutan Sampah Pasar', 4500000, 0, ?),
      (?, ?, ?, 'Beban Pakan Konsentrat & Rumput Fermentasi Kambing', 3200000, 0, ?),
      (?, ?, ?, 'Kas Kasir Unit Pasar Desa', 0, 4500000, ?),
      (?, ?, ?, 'Kas Operasional Unit Ketahanan Pangan', 0, 3200000, ?)
    `, [
            (0, uuid_1.v4)(), j4, coaMap.get('5.1.01.01'), buPasarId,
            (0, uuid_1.v4)(), j4, coaMap.get('5.2.01.01'), buPanganId,
            (0, uuid_1.v4)(), j4, coaMap.get('1.1.01.01'), buPasarId,
            (0, uuid_1.v4)(), j4, coaMap.get('1.1.01.02'), buPanganId
        ]);
        // 15. Financial Reports & CALK (Catatan atas Laporan Keuangan)
        const reportPosisi = (0, uuid_1.v4)();
        database_1.query.run(`
      INSERT INTO financial_reports (id, organization_id, period_id, report_type, version_number, status, signed_by_director, signed_by_treasurer, signed_at, notes)
      VALUES (?, ?, ?, 'posisi_keuangan', 1, 'approved', 'H. Rahmat Hidayat', 'Siti Nurhaliza, S.Ak.', '2026-10-28', 'Laporan Posisi Keuangan Semester II Tahun Buku 2026 disahkan')
    `, [reportPosisi, orgId, periodId]);
        // CALK Notes linked to report
        const calkNotes = [
            {
                code: 'CALK-01',
                cat: 'gambaran_umum',
                title: '1. Gambaran Umum dan Dasar Hukum BUMDesa',
                narrative: 'BUMDesa "Maju Bersama Sejahtera" Desa Sukamaju didirikan berdasarkan Peraturan Desa Sukamaju Nomor 04 Tahun 2021 dan berbadan hukum Kementerian Hukum dan HAM Nomor AHU-00142.AH.02.01.TAHUN 2021 sesuai amanat PP No. 11 Tahun 2021 tentang Badan Usaha Milik Desa dan Permendesa PDTT No. 3 Tahun 2021. Unit usaha yang aktif pada tahun buku 2026 terdiri dari Unit Pengelola Pasar Desa (220 kios, los, dan lapak) serta Unit Ketahanan Pangan Terpadu (Peternakan Kambing, Kolam Bioflok Lele, dan Kemitraan Tani Organik).'
            },
            {
                code: 'CALK-02',
                cat: 'kebijakan_akuntansi',
                title: '2. Ikhtisar Kebijakan Akuntansi Penting',
                narrative: 'Laporan Keuangan disusun sesuai dengan Standar Akuntansi Keuangan Entitas Mikro, Kecil, dan Menengah (SAK EMKM) dan SAK Entitas Privat sesuai Pedoman Akuntansi BUMDesa Kemendesa PDTT & BPKP. Dasar pengukuran menggunakan biaya historis (historical cost) dengan basis akrual. Pendapatan sewa kios diakui sesuai masa manfaat kontrak hunian. Persediaan pakan dan sarana produksi dinilai menggunakan metode Masuk Pertama Keluar Pertama (FIFO). Aset tetap bangunan pasar disusutkan menggunakan metode garis lurus dengan masa manfaat 20 tahun.'
            },
            {
                code: 'CALK-03',
                cat: 'penjelasan_akun',
                title: '3. Penjelasan Pos-Pos Laporan Posisi Keuangan & Kinerja Unit',
                narrative: 'Total Kas dan Setara Kas pada 28 Oktober 2026 tercatat sebesar Rp 352.800.000,00 terdiri dari Kas Kasir Pasar (Akun 1.1.01.01) Rp 94.000.000,00, Kas Operasional Ketahanan Pangan (Akun 1.1.01.02) Rp 8.800.000,00, dan Rekening Bank BPD Jateng (Akun 1.1.01.04) Rp 250.000.000,00. Piutang retribusi sewa kios (Akun 1.1.02.01) tercatat sebesar Rp 5.850.000,00 dari 15 pedagang yang dalam proses penagihan aktif.'
            },
            {
                code: 'CALK-04',
                cat: 'pengungkapan_lain',
                title: '4. Pengungkapan Kemitraan dan Ketahanan Pangan',
                narrative: 'BUMDesa bermitra dengan Kelompok Peternak Berkah Mendo (12 peternak anggota desa) dengan pola bagi hasil 50% BUMDesa dan 50% kelompok dari pertambahan nilai bobot cempe dan hasil panen sesuai Kepmendesa PDTT No. 82/2022. Populasi ternak kambing aktif tercatat sebanyak 39 ekor dan produksi panen lele bioflok mencapai 1,25 ton yang disalurkan langsung ke pedagang kuliner di Pasar Desa Sukamaju.'
            }
        ];
        for (let i = 0; i < calkNotes.length; i++) {
            const n = calkNotes[i];
            const noteId = (0, uuid_1.v4)();
            database_1.query.run(`
        INSERT INTO calk_notes (id, report_id, note_code, category, title, narrative, order_index)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [noteId, reportPosisi, n.code, n.cat, n.title, n.narrative, i + 1]);
            if (n.code === 'CALK-03') {
                database_1.query.run(`
          INSERT INTO calk_note_values (id, note_id, label, current_period_val, prev_period_val, notes)
          VALUES 
          (?, ?, '1.1.01.01 Kas Kasir Unit Pasar Desa', 94000000, 35000000, 'Saldo fisik kas terekonsiliasi berita acara kas register'),
          (?, ?, '1.1.01.02 Kas Operasional Unit Ketahanan Pangan', 8800000, 4200000, 'Saldo kas tunai bendahara lapangan ketahanan pangan'),
          (?, ?, '1.1.01.04 Bank BPD Jateng (Giro Operasional)', 250000000, 215000000, 'Rekening koran Bank BPD Jateng per 28 Okt 2026'),
          (?, ?, '1.2.01.02 Bangunan Gedung Kios & Los Pasar', 200000000, 200000000, 'Nilai perolehan historis aset pasar desa')
        `, [
                    (0, uuid_1.v4)(), noteId,
                    (0, uuid_1.v4)(), noteId,
                    (0, uuid_1.v4)(), noteId,
                    (0, uuid_1.v4)(), noteId
                ]);
            }
        }
        // 16. Audit Logs
        const auditEntries = [
            { action: 'LOGIN', entity: 'users', id: users[0].id, user: users[0].id, details: 'Login berhasil administrator via PWA Desktop' },
            { action: 'POST_JOURNAL', entity: 'journal_entries', id: j1, user: users[2].id, details: 'Posting jurnal saldo awal penyertaan modal APBDES Rp 500.000.000' },
            { action: 'POST_JOURNAL', entity: 'journal_entries', id: j2, user: users[2].id, details: 'Posting pendapatan sewa pasar periode Oktober 2026 Rp 48.500.000' },
            { action: 'APPROVE_REPORT', entity: 'financial_reports', id: reportPosisi, user: users[1].id, details: 'Pengesahan resmi Laporan Posisi Keuangan & CALK oleh Direktur' }
        ];
        for (const a of auditEntries) {
            database_1.query.run(`
        INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), a.user, a.action, a.entity, a.id, a.details]);
        }
        // 17. Persuratan, Perjanjian dan Aturan Regulasi BUMDesa
        const templates = [
            {
                id: (0, uuid_1.v4)(),
                code: 'TPL-SEWA-KIOS',
                cat: 'perjanjian_sewa',
                title: 'Surat Perjanjian Sewa Menyewa Tempat Usaha Kios/Los Pasar Desa',
                desc: 'Standar baku perjanjian sewa tempat usaha pasar desa (8 Pasal hukum)',
                body: `SURAT PERJANJIAN SEWA MENYEWA TEMPAT USAHA PASAR DESA SUKAMAJU
Nomor: {nomor_surat}

Pada hari ini, {hari_tanggal}, bertempat di Kantor BUMDesa "Maju Bersama Sejahtera" Desa Sukamaju, yang bertanda tangan di bawah ini:
1. Nama: {nama_pihak_pertama}
   Jabatan: {jabatan_pihak_pertama}
   Bertindak untuk dan atas nama BUMDesa "Maju Bersama Sejahtera", selanjutnya disebut PIHAK PERTAMA.
2. Nama: {nama_pihak_kedua}
   NIK: {nik_pihak_kedua}
   No. Telepon: {telepon_pihak_kedua}
   Alamat: {alamat_pihak_kedua}
   Bertindak untuk diri sendiri, selanjutnya disebut PIHAK KEDUA.

PASAL 1: OBJEK PERJANJIAN
PIHAK PERTAMA menyewakan kepada PIHAK KEDUA Tempat Usaha {jenis_unit} Kode {kode_unit} di {nama_zona}, Pasar Desa Sukamaju.

PASAL 2: JANGKA WAKTU
Perjanjian berlaku mulai {tanggal_mulai} sampai dengan {tanggal_selesai}.

PASAL 3: BIAYA SEWA
Tarif sewa disepakati sebesar Rp {nilai_sewa} per {siklus_sewa}, dibayarkan paling lambat tanggal 10 setiap awal periode.

PASAL 4: HAK & KEWAJIBAN
1. PIHAK KEDUA berhak menggunakan tempat usaha secara sah dan wajib mematuhi jam operasional pasar (04.00 - 17.00 WIB).
2. PIHAK KEDUA wajib menjaga kebersihan, ketertiban, dan dilarang keras memindahtangankan (subsewa) kepada pihak ketiga tanpa izin tertulis Direktur BUMDesa.

Demikian perjanjian ini dibuat rangkap dua dan bermaterai cukup.`,
                terms: JSON.stringify([
                    'Wajib menjaga kebersihan dan membuang sampah pada tempatnya',
                    'Dilarang melakukan subsewa liar ke pihak ketiga',
                    'Wajib mematuhi jam operasional pasar pukul 04.00 - 17.00 WIB',
                    'Pembayaran wajib melalui bukti kuitansi resmi BUMDesa'
                ])
            },
            {
                id: (0, uuid_1.v4)(),
                code: 'TPL-TATIB-PEDAGANG',
                cat: 'aturan_pedagang',
                title: 'Surat Keputusan Tata Tertib & Regulasi Pedagang Pasar Desa',
                desc: 'Aturan baku ketertiban pasar desa, jam operasional, retribusi kebersihan, dan sanksi SP1-SP3',
                body: `SURAT KEPUTUSAN DIREKTUR BUMDesa "MAJU BERSAMA SEJAHTERA"
TENTANG TATA TERTIB DAN ATURAN PEDAGANG PASAR DESA SUKAMAJU

BAB I: KETENTUAN UMUM
Setiap pedagang wajib terdaftar resmi dan memiliki kartu tanda pedagang pasar.

BAB II: JAM OPERASIONAL & BONGKAR MUAT
Jam operasional pasar adalah pukul 04.00 - 17.00 WIB. Bongkar muat kendaraan logistik hanya diizinkan pukul 02.00 - 05.30 WIB dan 17.00 - 19.00 WIB.

BAB III: RETRIBUSI & KEBERSIHAN
Retribusi harian lapak sebesar Rp 5.000,- dan iuran kebersihan bulanan Rp 30.000,-. Dilarang membuang limbah basah di lorong pejalan kaki.

BAB IV: SANKSI PELANGGARAN
1. Teguran Lisan (maks. 2x)
2. Surat Peringatan Pertama (SP-1)
3. Surat Peringatan Kedua (SP-2)
4. Surat Peringatan Ketiga (SP-3) & Pembekuan Hak Usaha.`,
                terms: JSON.stringify([
                    'Jam operasional wajib ditaati: 04.00 - 17.00 WIB',
                    'Retribusi karcis harian Rp 5.000,- wajib dibayarkan ke petugas resmi',
                    'Iuran sampah bulanan Rp 30.000,-',
                    'Sanksi tegas penertiban bagi pedagang yang melanggar'
                ])
            },
            {
                id: (0, uuid_1.v4)(),
                code: 'TPL-JUAL-BELI-PANGAN',
                cat: 'perjanjian_jual_beli',
                title: 'Surat Perjanjian Jual Beli Komoditas Ketahanan Pangan',
                desc: 'Format perjanjian jual beli hasil panen peternakan, perikanan, dan pertanian desa',
                body: `SURAT PERJANJIAN JUAL BELI HASIL KETAHANAN PANGAN
Nomor: {nomor_surat}

Pada hari ini, {hari_tanggal}, disepakati transaksi jual beli antara:
PIHAK PERTAMA (Penjual): Unit Ketahanan Pangan BUMDesa "Maju Bersama Sejahtera"
PIHAK KEDUA (Pembeli): {nama_pihak_kedua}

Dengan ketentuan transaksi:
1. Komoditas: {rincian_komoditas}
2. Kuantitas: {kuantitas_barang}
3. Nilai Transaksi: Rp {nilai_total}
4. Penyerahan dilakukan secara tunai/transfer saat timbang di lokasi.`,
                terms: JSON.stringify([
                    'Penimbangan disaksikan bersama di lokasi sentra pangan',
                    'Hewan ternak / ikan bersertifikat sehat dan segar',
                    'Pembayaran lunas sebelum muat angkut'
                ])
            },
            {
                id: (0, uuid_1.v4)(),
                code: 'TPL-KEMITRAAN-TERNAK',
                cat: 'kemitraan',
                title: 'Surat Perjanjian Kemitraan Bagi Hasil Ketahanan Pangan',
                desc: 'Kerjasama penggemukan ternak kambing kemitraan kelompok desa sesuai Kepmendesa 82/2022',
                body: `SURAT PERJANJIAN KEMITRAAN BAGI HASIL USAHA KETAHANAN PANGAN
Nomor: {nomor_surat}

Perjanjian Kemitraan Penggemukan Kambing Etawa Sistem Bagi Hasil:
PIHAK PERTAMA: Direktur BUMDesa "Maju Bersama Sejahtera"
PIHAK KEDUA: Ketua Kelompok Peternak Berkah Mendo

Ketentuan Bagi Hasil:
1. BUMDesa menyediakan fasilitas kandang, indukan, dan pakan konsentrat.
2. Kelompok mitra menyediakan pemeliharaan harian dan pakan hijauan.
3. Keuntungan bersih dibagi 50% BUMDesa dan 50% Kelompok Peternak.`,
                terms: JSON.stringify([
                    'Bagi hasil 50% BUMDesa : 50% Kelompok Peternak',
                    'Mortalitas dan kelahiran wajib dicatat di log harian',
                    'Penjualan dikoordinasikan bersama pengelola BUMDesa'
                ])
            },
            {
                id: (0, uuid_1.v4)(),
                code: 'TPL-SP1-TUNGGAKAN',
                cat: 'surat_peringatan',
                title: 'Surat Peringatan Pertama (SP-1) Tunggakan Sewa Pasar',
                desc: 'Surat teguran resmi tunggakan pembayaran tempat usaha pasar desa',
                body: `SURAT PERINGATAN PERTAMA (SP-1)
Nomor: {nomor_surat}

Kepada Yth. {nama_pihak_kedua} (Penyewa Unit {kode_unit})
Pasar Desa Sukamaju

Berdasarkan pembukuan kasir pasar, Saudara tercatat memiliki tunggakan sewa sebesar Rp {nilai_tunggakan}.
Dimohon segera melunasi kewajiban tersebut dalam waktu 7 (tujuh) hari kerja sejak surat ini diterima.`,
                terms: JSON.stringify([
                    'Batas penyelesaian: 7 hari kerja',
                    'Konfirmasi pembayaran ke bendahara pasar desa'
                ])
            },
            {
                id: (0, uuid_1.v4)(),
                code: 'TPL-BAST-TEMPAT',
                cat: 'bast',
                title: 'Berita Acara Serah Terima (BAST) Kunci & Tempat Usaha Pasar',
                desc: 'Serah terima resmi fisik kios/los, kunci rolling door, dan instalasi listrik',
                body: `BERITA ACARA SERAH TERIMA TEMPAT USAHA PASAR
Nomor: {nomor_surat}

Telah dilakukan serah terima tempat usaha:
- Kode Unit: {kode_unit} ({nama_zona})
- Penerima: {nama_pihak_kedua}
- Fasilitas: Rolling door berfungsi baik (2 buah anak kunci), instalasi listrik PLN MCB, lantai bersih siap pakai.`,
                terms: JSON.stringify([
                    'Kondisi fisik tempat usaha diterima dalam keadaan bersih dan baik',
                    'Penyewa bertanggung jawab atas pemeliharaan rutin'
                ])
            }
        ];
        for (const t of templates) {
            database_1.query.run(`
        INSERT INTO letter_templates (id, template_code, category, title, description, body_template, terms_template)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [t.id, t.code, t.cat, t.title, t.desc, t.body, t.terms]);
        }
        // Realistic Issued Documents
        const docs = [
            {
                num: '001/SPK-PSR/BUMD-SKM/X/2026',
                type: 'perjanjian_sewa',
                title: 'Perjanjian Sewa Kios K-001 (Warung Nasi Berkah)',
                bu: buPasarId,
                secondName: 'Ibu Hj. Aminah',
                secondNik: '3302194801750001',
                secondPhone: '081329104819',
                secondAddr: 'RT 01/RW 02 Desa Sukamaju',
                unitCode: 'K-001',
                effDate: '2026-01-01',
                expDate: '2026-12-31',
                val: 4200000,
                content: `SURAT PERJANJIAN SEWA MENYEWA TEMPAT USAHA PASAR DESA SUKAMAJU
Nomor: 001/SPK-PSR/BUMD-SKM/X/2026

PIHAK PERTAMA: H. Rahmat Hidayat (Direktur BUMDesa "Maju Bersama Sejahtera")
PIHAK KEDUA: Ibu Hj. Aminah (Penyewa Kios Kuliner)

Objek Sewa: Kios Permanen Kode K-001 Zona Kuliner & Sembako (12 m2)
Masa Berlaku: 1 Januari 2026 s/d 31 Desember 2026
Nilai Sewa: Rp 4.200.000,- / tahun (Rp 350.000,- / bulan)
Ketentuan: Penyewa wajib menjaga kebersihan, mematuhi jam buka pasar (04.00-17.00 WIB), dilarang memindahtangankan kios kepada pihak lain tanpa persetujuan tertulis pengelola pasar.`,
                terms: JSON.stringify(['Menjaga kebersihan harian kios kuliner', 'Dilarang subsewa liar', 'Menyediakan APAR mini tabung gas']),
                status: 'ditandatangani',
                s1: 1, s2: 1
            },
            {
                num: '002/SPK-PSR/BUMD-SKM/X/2026',
                type: 'perjanjian_sewa',
                title: 'Perjanjian Sewa Los L-005 (Sembako Lancar)',
                bu: buPasarId,
                secondName: 'Bpk. Slamet Riyadi',
                secondNik: '3302191205820003',
                secondPhone: '081329204820',
                secondAddr: 'RT 02/RW 02 Desa Sukamaju',
                unitCode: 'L-005',
                effDate: '2026-01-01',
                expDate: '2026-12-31',
                val: 2400000,
                content: `SURAT PERJANJIAN SEWA MENYEWA TEMPAT USAHA PASAR DESA SUKAMAJU
Nomor: 002/SPK-PSR/BUMD-SKM/X/2026

PIHAK PERTAMA: H. Rahmat Hidayat (Direktur BUMDesa "Maju Bersama Sejahtera")
PIHAK KEDUA: Bpk. Slamet Riyadi (Toko Sembako Lancar)

Objek Sewa: Los Semi-Tertutup Kode L-005 Zona Pakaian & Klontong (8 m2)
Masa Berlaku: 1 Januari 2026 s/d 31 Desember 2026
Nilai Sewa: Rp 2.400.000,- / tahun (Rp 200.000,- / bulan)`,
                terms: JSON.stringify(['Menjaga kerapian lorong los', 'Tidak menumpuk kardus melebihi tinggi partisi']),
                status: 'ditandatangani',
                s1: 1, s2: 1
            },
            {
                num: '001/TATIB-PSR/BUMD-SKM/2026',
                type: 'aturan_pedagang',
                title: 'Surat Keputusan Tata Tertib & Kode Etik Pedagang Pasar Desa',
                bu: buPasarId,
                secondName: 'Seluruh Pedagang Pasar Desa Sukamaju (220 Unit)',
                secondNik: '-',
                secondPhone: '0281-789012',
                secondAddr: 'Kompleks Pasar Desa Sukamaju',
                unitCode: 'SEMUA-ZONA',
                effDate: '2026-01-01',
                expDate: '2028-12-31',
                val: 0,
                content: `SURAT KEPUTUSAN DIREKTUR BUMDesa "MAJU BERSAMA SEJAHTERA"
NOMOR: 001/TATIB-PSR/BUMD-SKM/2026
TENTANG TATA TERTIB, KODE ETIK, DAN SANKSI PEDAGANG PASAR DESA

Menetapkan:
1. Jam operasional harian: Pukul 04.00 - 17.00 WIB.
2. Kewajiban kebersihan dan iuran sampah bulanan Rp 30.000,-.
3. Larangan keras memperjualbelikan hak sewa kios/los kepada pihak lain tanpa izin Direktur BUMDesa.
4. Sanksi penertiban bertahap: Peringatan Lisan, SP-1, SP-2, SP-3, hingga pencabutan izin hunian.`,
                terms: JSON.stringify(['Jam operasional 04.00-17.00 WIB', 'Retribusi resmi Rp 5.000/hari', 'Larangan subsewa']),
                status: 'diterbitkan',
                s1: 1, s2: 0
            },
            {
                num: '001/PJB-PNG/BUMD-SKM/X/2026',
                type: 'perjanjian_jual_beli',
                title: 'Perjanjian Jual Beli Ternak Kambing Jantan Dewasa (3 Ekor)',
                bu: buPanganId,
                secondName: 'Pedagang Ternak Pasar Hewan (Bpk. Wagito)',
                secondNik: '3302191508780005',
                secondPhone: '085291443322',
                secondAddr: 'Kecamatan Banyumas',
                unitCode: 'BATCH-KMB-26A',
                effDate: '2026-10-12',
                expDate: '2026-10-15',
                val: 8400000,
                content: `SURAT PERJANJIAN JUAL BELI KOMODITAS TERNAK KAMBING
Nomor: 001/PJB-PNG/BUMD-SKM/X/2026

PIHAK PERTAMA (Penjual): Unit Ketahanan Pangan BUMDesa "Maju Bersama Sejahtera"
PIHAK KEDUA (Pembeli): Bpk. Wagito (Pedagang Pasar Hewan)

Objek Transaksi: 3 ekor Kambing Jantan Etawa Dewasa Bobot Rata-rata 42 kg
Harga Satuan: Rp 2.800.000,- / ekor
Total Transaksi: Rp 8.400.000,- (Lunas Tunai)
Serah terima dilakukan di Sentra Peternakan Terpadu Desa Sukamaju dengan kondisi sehat dan telah diperiksa mantri hewan.`,
                terms: JSON.stringify(['Timbang hidup di lokasi kandang', 'Kondisi sehat bersertifikat mantri hewan', 'Lunas tunai']),
                status: 'ditandatangani',
                s1: 1, s2: 1
            },
            {
                num: '002/PJB-PNG/BUMD-SKM/X/2026',
                type: 'perjanjian_jual_beli',
                title: 'Perjanjian Pasokan Ikan Segar Bioflok Lele Mutiara (150 Kg)',
                bu: buPanganId,
                secondName: 'Warung Makan Pecel Lele Sejahtera (Ibu Sumiati)',
                secondNik: '3302195503850002',
                secondPhone: '081299887766',
                secondAddr: 'Jl. Raya Karangmulya No. 45',
                unitCode: 'Kolam D3-01',
                effDate: '2026-10-20',
                expDate: '2026-10-22',
                val: 3600000,
                content: `SURAT PERJANJIAN PASOKAN IKAN LELE BIOFLOK SEGAR
Nomor: 002/PJB-PNG/BUMD-SKM/X/2026

PIHAK PERTAMA (Penjual): Unit Ketahanan Pangan BUMDesa "Maju Bersama Sejahtera"
PIHAK KEDUA (Pembeli): Warung Makan Pecel Lele Sejahtera

Objek Transaksi: 150 kg Ikan Lele Mutiara Segar Konsumsi (Size 8-10 ekor/kg)
Harga Satuan: Rp 24.000,- / kg
Total Transaksi: Rp 3.600.000,- (Lunas Tunai saat panen timbang)`,
                terms: JSON.stringify(['Kondisi hidup segar saat timbang', 'Toleransi susut air 1%', 'Pengambilan mandiri di lokasi bioflok']),
                status: 'ditandatangani',
                s1: 1, s2: 1
            },
            {
                num: '001/MOU-KMT/BUMD-SKM/2026',
                type: 'kemitraan',
                title: 'Perjanjian Kemitraan Ketahanan Pangan Ternak Kambing Sistem Bagi Hasil',
                bu: buPanganId,
                secondName: 'Kelompok Peternak Berkah Mendo (Ketua: Bpk. Kasno Widodo)',
                secondNik: '3302190804700002',
                secondPhone: '085291827364',
                secondAddr: 'RT 03/RW 04 Dusun Krajan Desa Sukamaju',
                unitCode: 'PROG-KMB-01',
                effDate: '2026-02-01',
                expDate: '2027-02-01',
                val: 50000000,
                content: `SURAT PERJANJIAN KEMITRAAN USAHA KETAHANAN PANGAN
Nomor: 001/MOU-KMT/BUMD-SKM/2026

Dasar: Keputusan Menteri Desa PDTT No. 82 Tahun 2022 tentang Ketahanan Pangan di Desa.
PIHAK PERTAMA: Direktur BUMDesa "Maju Bersama Sejahtera" Desa Sukamaju
PIHAK KEDUA: Kelompok Peternak Berkah Mendo (12 anggota peternak desa)

Ketentuan Kerjasama:
1. Modal Indukan: 40 ekor bibit kambing etawa unggul (senilai Rp 48.000.000,-) didanai dari alokasi Ketahanan Pangan BUMDesa.
2. Pemeliharaan: Anggota kelompok bertanggung jawab atas penyediaan hijauan pakan ternak harian dan sanitasi kandang.
3. Bagi Hasil: Keuntungan bersih dari penjualan ternak dan anakan dibagi 50% untuk BUMDesa dan 50% untuk Kelompok Peternak.`,
                terms: JSON.stringify(['Bagi hasil 50% : 50% setelah biaya konsentrat', 'Mortalitas wajib divisum mantri hewan', 'Laporan bulanan rutin']),
                status: 'ditandatangani',
                s1: 1, s2: 1
            },
            {
                num: '001/SP-1/PSR/BUMD-SKM/X/2026',
                type: 'surat_peringatan',
                title: 'Surat Peringatan Pertama (SP-1) Tunggakan Retribusi Kios K-012',
                bu: buPasarId,
                secondName: 'Bpk. Ahmad Fauzi (Ayam Potong Segar)',
                secondNik: '3302192209800004',
                secondPhone: '081329504825',
                secondAddr: 'RT 04/RW 02 Desa Sukamaju',
                unitCode: 'K-012',
                effDate: '2026-10-20',
                expDate: '2026-10-27',
                val: 380000,
                content: `SURAT PERINGATAN PERTAMA (SP-1)
Nomor: 001/SP-1/PSR/BUMD-SKM/X/2026

Kepada Yth. Bpk. Ahmad Fauzi (Penyewa Kios K-012)
Pasar Desa Sukamaju

Berdasarkan catatan kasir pasar, Saudara tercatat memiliki tunggakan pembayaran sewa dan retribusi kebersihan bulan Oktober 2026 sebesar Rp 380.000,- yang telah melewati jatuh tempo 10 Oktober 2026.
Dimohon untuk menyelesaikan kewajiban tersebut dalam waktu 7 (tujuh) hari kerja terhitung sejak diterimanya surat ini.`,
                terms: JSON.stringify(['Batas pelunasan: 27 Oktober 2026', 'Klarifikasi ke loket kasir pasar']),
                status: 'diterbitkan',
                s1: 1, s2: 0
            },
            {
                num: '001/BAST/PSR/BUMD-SKM/2026',
                type: 'bast',
                title: 'Berita Acara Serah Terima (BAST) Kunci & Tempat Usaha Kios K-001',
                bu: buPasarId,
                secondName: 'Ibu Hj. Aminah',
                secondNik: '3302194801750001',
                secondPhone: '081329104819',
                secondAddr: 'RT 01/RW 02 Desa Sukamaju',
                unitCode: 'K-001',
                effDate: '2026-01-02',
                expDate: null,
                val: 0,
                content: `BERITA ACARA SERAH TERIMA TEMPAT USAHA PASAR
Nomor: 001/BAST/PSR/BUMD-SKM/2026

Telah dilakukan serah terima tempat usaha Kios Kode K-001 Zona Kuliner berukuran 12 m2 kepada Ibu Hj. Aminah dengan fasilitas rolling door, 2 anak kunci asli, dan instalasi listrik dalam keadaan baik dan berfungsi normal.`,
                terms: JSON.stringify(['Kunci dan rolling door diterima baik', 'Pemeliharaan harian menjadi tanggung jawab penyewa']),
                status: 'ditandatangani',
                s1: 1, s2: 1
            }
        ];
        for (const d of docs) {
            database_1.query.run(`
        INSERT INTO legal_documents (
          id, organization_id, business_unit_id, document_number, document_type, title,
          first_party_name, first_party_role, second_party_name, second_party_id_number,
          second_party_phone, second_party_address, related_unit_code, effective_date, expiry_date,
          financial_value, content, terms, status, signed_first_party, signed_second_party, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
                (0, uuid_1.v4)(), orgId, d.bu, d.num, d.type, d.title,
                'H. Rahmat Hidayat', 'Direktur BUMDesa "Maju Bersama Sejahtera"',
                d.secondName, d.secondNik, d.secondPhone, d.secondAddr, d.unitCode,
                d.effDate, d.expDate, d.val, d.content, d.terms, d.status,
                d.s1, d.s2, users[1].id
            ]);
        }
        console.log('[Database] Seeding selesai dengan sukses!');
        console.log(`- 1 Organisasi (${existingOrg ? 'Existing' : 'Desa Sukamaju'})`);
        console.log(`- 3 Unit Usaha (Pasar, Pangan, Saprodi)`);
        console.log(`- 6 Pengguna Sistem (Admin, Direktur, Bendahara, Petugas Pasar, Pengelola Pangan, Pengawas)`);
        console.log(`- 220 Tempat Usaha Pasar (40 Kios, 60 Los, 50 Los Basah, 70 Lapak)`);
        console.log(`- 65 Pedagang & Riwayat Hunian + Tagihan`);
        console.log(`- Program Ketahanan Pangan (Kambing Etawa, Bioflok Lele, Sawah Organik)`);
        console.log(`- Bagan Akun (COA), Jurnal Umum Seimbang, Kas & Bank`);
        console.log(`- Laporan Keuangan & Catatan atas Laporan Keuangan (CALK)`);
        console.log(`- 8 Dokumen Persuratan, Perjanjian Sewa, Aturan Pedagang, Jual Beli & Kemitraan`);
    });
}
// Jalankan otomatis jika dipanggil langsung via cli
if (require.main === module) {
    runMigrationsAndSeed();
}

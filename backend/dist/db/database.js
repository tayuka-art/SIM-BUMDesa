"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.query = void 0;
const node_sqlite_1 = require("node:sqlite");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const dataDir = node_path_1.default.resolve(__dirname, '../../../data');
if (!node_fs_1.default.existsSync(dataDir)) {
    node_fs_1.default.mkdirSync(dataDir, { recursive: true });
}
const dbPath = node_path_1.default.join(dataDir, 'bumdesa.db');
const db = new node_sqlite_1.DatabaseSync(dbPath);
// Enable foreign keys and WAL mode for reliability
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');
// Auto-migration for organization profile & theme columns
try {
    db.exec('ALTER TABLE organizations ADD COLUMN logo_bumdes_url TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE organizations ADD COLUMN logo_desa_url TEXT;');
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN theme_color TEXT DEFAULT 'emerald';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN theme_mode TEXT DEFAULT 'light';");
}
catch (_) { }
// Auto-migration for organization structural officers (Pengurus & Pejabat BUMDesa)
try {
    db.exec('ALTER TABLE organizations ADD COLUMN leader_name TEXT;');
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN director_name TEXT DEFAULT 'H. Rahmat Hidayat';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN director_title TEXT DEFAULT 'Direktur BUMDesa';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN director_nik TEXT DEFAULT '3302151208850001';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN director_phone TEXT DEFAULT '0812-3456-7890';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN director_sk TEXT DEFAULT 'SK Kepala Desa No. 04/2021';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN secretary_name TEXT DEFAULT 'Bambang Sutrisno, S.Kom.';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN secretary_title TEXT DEFAULT 'Sekretaris BUMDesa';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN secretary_nik TEXT DEFAULT '3302151406880003';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN secretary_phone TEXT DEFAULT '0813-9876-5432';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN treasurer_name TEXT DEFAULT 'Siti Nurhaliza, S.Ak.';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN treasurer_title TEXT DEFAULT 'Bendahara / Akuntan BUMDesa';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN treasurer_nik TEXT DEFAULT '3302152504920002';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN treasurer_phone TEXT DEFAULT '0857-1122-3344';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN treasurer_reg_no TEXT DEFAULT 'Register Akuntan Desa No. 8921/BUMDES/2022';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN advisor_name TEXT DEFAULT 'H. Ahmad Supriyanto, S.Sos.';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN advisor_title TEXT DEFAULT 'Penasihat (Kepala Desa)';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN supervisor_name TEXT DEFAULT 'Drs. H. Mulyono';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE organizations ADD COLUMN supervisor_title TEXT DEFAULT 'Ketua Badan Pengawas';");
}
catch (_) { }
// Auto-migration v1.4: sidik jari isi laporan untuk idempotensi pengesahan
// dan lencana integritas dokumen (bukan angka jam).
try {
    db.exec('ALTER TABLE financial_reports ADD COLUMN document_hash TEXT;');
}
catch (_) { }
// Auto-migration v1.4.1: pengaturan persentase alokasi SHU (satu baris).
// Bila belum pernah diubah, laporan memakai bawaan 35/20/25/10/10.
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS shu_allocation_settings (
      id TEXT PRIMARY KEY,
      pades_percent INTEGER NOT NULL DEFAULT 35,
      cadangan_percent INTEGER NOT NULL DEFAULT 20,
      pengurus_percent INTEGER NOT NULL DEFAULT 25,
      pendidikan_percent INTEGER NOT NULL DEFAULT 10,
      sosial_percent INTEGER NOT NULL DEFAULT 10,
      updated_at TEXT DEFAULT (datetime('now')),
      updated_by TEXT
    );
  `);
}
catch (_) { }
// Auto-migration v1.4.2: override isi LPJ per periode (Bab III, V, XII, XIII).
// Nilai di sini MENGGANTIKAN tampilan angka/teks yang dihitung sistem untuk
// periode tersebut; jurnal & data operasional TIDAK berubah. Menghapus
// override mengembalikan tampilan ke data sistem.
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS lpj_content_overrides (
      id TEXT PRIMARY KEY,
      period_type TEXT NOT NULL,
      year TEXT NOT NULL,
      semester TEXT NOT NULL DEFAULT '1',
      field_key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now')),
      updated_by TEXT,
      UNIQUE(period_type, year, semester, field_key)
    );
  `);
}
catch (_) { }
// Auto-migration v1.4.3: bukti transaksi (struk/kuitansi) per jurnal.
// File disimpan sebagai BLOB di database agar ikut backup & restore
// (tidak ada file terpisah yang bisa hilang saat pindah komputer).
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS journal_attachments (
      id TEXT PRIMARY KEY,
      journal_entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_data BLOB NOT NULL,
      description TEXT,
      uploaded_by TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
    db.exec('CREATE INDEX IF NOT EXISTS idx_journal_attachments_entry ON journal_attachments(journal_entry_id);');
}
catch (_) { }
// Ensure seed default values are populated if null or empty
try {
    db.exec(`
    UPDATE organizations 
    SET director_name = COALESCE(NULLIF(director_name, ''), 'H. Rahmat Hidayat'),
        director_title = COALESCE(NULLIF(director_title, ''), 'Direktur BUMDesa'),
        director_nik = COALESCE(NULLIF(director_nik, ''), '3302151208850001'),
        director_phone = COALESCE(NULLIF(director_phone, ''), '0812-3456-7890'),
        director_sk = COALESCE(NULLIF(director_sk, ''), 'SK Kepala Desa No. 04/2021'),
        secretary_name = COALESCE(NULLIF(secretary_name, ''), 'Bambang Sutrisno, S.Kom.'),
        secretary_title = COALESCE(NULLIF(secretary_title, ''), 'Sekretaris BUMDesa'),
        secretary_nik = COALESCE(NULLIF(secretary_nik, ''), '3302151406880003'),
        secretary_phone = COALESCE(NULLIF(secretary_phone, ''), '0813-9876-5432'),
        treasurer_name = COALESCE(NULLIF(treasurer_name, ''), 'Siti Nurhaliza, S.Ak.'),
        treasurer_title = COALESCE(NULLIF(treasurer_title, ''), 'Bendahara / Akuntan BUMDesa'),
        treasurer_nik = COALESCE(NULLIF(treasurer_nik, ''), '3302152504920002'),
        treasurer_phone = COALESCE(NULLIF(treasurer_phone, ''), '0857-1122-3344'),
        treasurer_reg_no = COALESCE(NULLIF(treasurer_reg_no, ''), 'Register Akuntan Desa No. 8921/BUMDES/2022'),
        advisor_name = COALESCE(NULLIF(advisor_name, ''), 'H. Ahmad Supriyanto, S.Sos.'),
        advisor_title = COALESCE(NULLIF(advisor_title, ''), 'Penasihat (Kepala Desa)'),
        supervisor_name = COALESCE(NULLIF(supervisor_name, ''), 'Drs. H. Mulyono'),
        supervisor_title = COALESCE(NULLIF(supervisor_title, ''), 'Ketua Badan Pengawas'),
        leader_name = COALESCE(NULLIF(leader_name, ''), 'H. Rahmat Hidayat')
    WHERE director_name IS NULL OR director_name = '';
  `);
}
catch (_) { }
// Auto-migration for business_units columns
try {
    db.exec('ALTER TABLE business_units ADD COLUMN manager_name TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE business_units ADD COLUMN phone TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE business_units ADD COLUMN email TEXT;');
}
catch (_) { }
// Auto-migration for market_units ownership, proof, and price columns
try {
    db.exec("ALTER TABLE market_units ADD COLUMN owner_name TEXT DEFAULT 'Pemerintah Desa Blederan / BUMDesa';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE market_units ADD COLUMN ownership_status TEXT DEFAULT 'aset_desa_bumdes';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE market_units ADD COLUMN ownership_proof TEXT DEFAULT 'Buku Inventaris Desa & SK Kades Blederan';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE market_units ADD COLUMN rental_proof TEXT;");
}
catch (_) { }
try {
    db.exec("ALTER TABLE market_units ADD COLUMN purchase_price REAL DEFAULT 0;");
}
catch (_) { }
// Auto-migration for market_unit_histories table
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS market_unit_histories (
      id TEXT PRIMARY KEY,
      market_unit_id TEXT NOT NULL REFERENCES market_units(id) ON DELETE CASCADE,
      change_type TEXT NOT NULL DEFAULT 'sewa',
      party_name TEXT NOT NULL,
      id_number TEXT,
      phone TEXT,
      proof_document TEXT,
      start_date TEXT NOT NULL,
      end_date TEXT,
      price REAL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}
catch (_) { }
// Auto-migration for journal_templates table
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS journal_templates (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      business_unit_id TEXT,
      name TEXT NOT NULL,
      description TEXT,
      lines TEXT NOT NULL,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);
}
catch (_) { }
// Auto-migration for lpj_sections table
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS lpj_sections (
      id TEXT PRIMARY KEY,
      section_key TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      order_index INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now')),
      updated_by TEXT
    );
  `);
}
catch (_) { }
// Auto-migration for fixed assets & depreciation tracking
try {
    db.exec('ALTER TABLE assets ADD COLUMN organization_id TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN asset_account_id TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN accumulated_account_id TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN expense_account_id TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN salvage_value REAL DEFAULT 0;');
}
catch (_) { }
try {
    db.exec("ALTER TABLE assets ADD COLUMN depreciation_method TEXT DEFAULT 'garis_lurus';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE assets ADD COLUMN acquisition_source TEXT DEFAULT 'pembelian_kas';");
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN funding_account_id TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN acquisition_journal_id TEXT;');
}
catch (_) { }
try {
    db.exec('ALTER TABLE assets ADD COLUMN last_depreciated_period TEXT;');
}
catch (_) { }
try {
    db.exec("ALTER TABLE assets ADD COLUMN status TEXT DEFAULT 'aktif';");
}
catch (_) { }
try {
    db.exec("ALTER TABLE assets ADD COLUMN created_at TEXT DEFAULT (datetime('now'));");
}
catch (_) { }
try {
    db.exec("ALTER TABLE assets ADD COLUMN updated_at TEXT DEFAULT (datetime('now'));");
}
catch (_) { }
try {
    db.exec(`
    CREATE TABLE IF NOT EXISTS asset_depreciations (
      id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      period_ym TEXT NOT NULL,
      depreciation_date TEXT NOT NULL,
      amount REAL NOT NULL,
      accumulated_after REAL NOT NULL,
      book_value_after REAL NOT NULL,
      journal_entry_id TEXT,
      reversal_journal_id TEXT,
      status TEXT NOT NULL DEFAULT 'posted',
      notes TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}
catch (_) { }
exports.query = {
    all: (sql, params = []) => {
        const stmt = db.prepare(sql);
        return stmt.all(...params);
    },
    get: (sql, params = []) => {
        const stmt = db.prepare(sql);
        const result = stmt.get(...params);
        return (result || undefined);
    },
    run: (sql, params = []) => {
        const stmt = db.prepare(sql);
        return stmt.run(...params);
    },
    exec: (sql) => {
        db.exec(sql);
    },
    transaction: (fn) => {
        db.exec('BEGIN IMMEDIATE');
        try {
            const res = fn();
            db.exec('COMMIT');
            return res;
        }
        catch (err) {
            db.exec('ROLLBACK');
            throw err;
        }
    }
};
exports.default = db;

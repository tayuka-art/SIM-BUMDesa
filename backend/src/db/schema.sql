-- SISTEM MANAJEMEN BUMDesa V1.0 SCHEMA
-- Sesuai Blueprint: Organisasi, Unit Usaha, Pasar, Ketahanan Pangan, Akuntansi, CALK, Audit & Sinkronisasi

CREATE TABLE IF NOT EXISTS organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    organization_code TEXT UNIQUE NOT NULL,
    village_name TEXT NOT NULL,
    district_name TEXT,
    regency_name TEXT,
    province_name TEXT,
    legal_identity_number TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    logo_bumdes_url TEXT,
    logo_desa_url TEXT,
    theme_color TEXT DEFAULT 'emerald',
    theme_mode TEXT DEFAULT 'light',
    -- Pejabat & struktur pengurus (dulu hanya ditambah lewat ALTER TABLE
    -- di database.ts saat startup, sehingga DB baru hasil seed yang
    -- membuat ulang tabel dari schema.sql ini kehilangan kolom-kolom ini
    -- dan GET /api/organization sempat 500; kini jadi bagian skema).
    leader_name TEXT DEFAULT 'H. Rahmat Hidayat',
    director_name TEXT DEFAULT 'H. Rahmat Hidayat',
    director_title TEXT DEFAULT 'Direktur BUMDesa',
    director_nik TEXT DEFAULT '3302151208850001',
    director_phone TEXT DEFAULT '0812-3456-7890',
    director_sk TEXT DEFAULT 'SK Kepala Desa No. 04/2021',
    secretary_name TEXT DEFAULT 'Bambang Sutrisno, S.Kom.',
    secretary_title TEXT DEFAULT 'Sekretaris BUMDesa',
    secretary_nik TEXT DEFAULT '3302151406880003',
    secretary_phone TEXT DEFAULT '0813-9876-5432',
    treasurer_name TEXT DEFAULT 'Siti Nurhaliza, S.Ak.',
    treasurer_title TEXT DEFAULT 'Bendahara / Akuntan BUMDesa',
    treasurer_nik TEXT DEFAULT '3302152504920002',
    treasurer_phone TEXT DEFAULT '0857-1122-3344',
    treasurer_reg_no TEXT DEFAULT 'Register Akuntan Desa No. 8921/BUMDES/2022',
    advisor_name TEXT DEFAULT 'H. Ahmad Supriyanto, S.Sos.',
    advisor_title TEXT DEFAULT 'Penasihat (Kepala Desa)',
    supervisor_name TEXT DEFAULT 'Drs. H. Mulyono',
    supervisor_title TEXT DEFAULT 'Ketua Badan Pengawas',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS business_units (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    unit_type TEXT NOT NULL, -- 'pasar', 'peternakan', 'pertanian', 'perikanan', 'perdagangan', 'jasa', 'pariwisata', 'air_bersih', 'keuangan_mikro', 'pengolahan_sampah', 'lainnya'
    description TEXT,
    manager_name TEXT,
    phone TEXT,
    email TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(organization_id, code)
);

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL, -- 'admin', 'direktur', 'bendahara', 'petugas_pasar', 'pengelola_pangan', 'pengawas'
    display_name TEXT NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS user_roles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    role_id TEXT NOT NULL REFERENCES roles(id),
    business_unit_id TEXT REFERENCES business_units(id)
);

CREATE TABLE IF NOT EXISTS accounting_periods (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    name TEXT NOT NULL, -- 'Tahun Buku 2026', 'Semester I 2026'
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    is_closed INTEGER DEFAULT 0,
    closed_at TEXT,
    closed_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
);

-- ==========================================
-- MODUL 1: PASAR DESA (151 - 500 KIOS/LOS/LAPAK)
-- ==========================================

CREATE TABLE IF NOT EXISTS merchants (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    merchant_code TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    nik TEXT,
    phone TEXT,
    address TEXT,
    business_type TEXT, -- 'sembako', 'pakaian', 'sayur_mayur', 'kuliner', 'daging_ikan', 'lainnya'
    status TEXT DEFAULT 'aktif', -- 'aktif', 'nonaktif'
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS market_zones (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    zone_code TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    color_code TEXT DEFAULT '#3b82f6',
    UNIQUE(business_unit_id, zone_code)
);

CREATE TABLE IF NOT EXISTS market_units (
    id TEXT PRIMARY KEY,
    zone_id TEXT NOT NULL REFERENCES market_zones(id),
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    unit_code TEXT NOT NULL, -- e.g. 'K-001', 'L-015', 'LP-102'
    unit_type TEXT NOT NULL, -- 'kios', 'los', 'lapak'
    area_m2 REAL DEFAULT 0,
    daily_rate REAL DEFAULT 0,
    monthly_rate REAL DEFAULT 0,
    annual_rate REAL DEFAULT 0,
    purchase_price REAL DEFAULT 0, -- Harga Beli / Nilai Aset Kios
    owner_name TEXT DEFAULT 'Pemerintah Desa Blederan / BUMDesa', -- Nama Pemilik
    ownership_status TEXT DEFAULT 'aset_desa_bumdes', -- 'aset_desa_bumdes', 'perorangan', 'hak_pakai'
    ownership_proof TEXT DEFAULT 'Buku Inventaris Desa & SK Kades Blederan', -- Bukti Kepemilikan
    rental_proof TEXT, -- Bukti Sewa / Dokumen Kontrak Aktif
    status TEXT DEFAULT 'tersedia', -- 'tersedia', 'terisi', 'menunggak', 'pemeliharaan'
    coord_x REAL DEFAULT 0,
    coord_y REAL DEFAULT 0,
    width REAL DEFAULT 60,
    height REAL DEFAULT 40,
    metadata TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(business_unit_id, unit_code)
);

CREATE TABLE IF NOT EXISTS market_unit_histories (
    id TEXT PRIMARY KEY,
    market_unit_id TEXT NOT NULL REFERENCES market_units(id) ON DELETE CASCADE,
    change_type TEXT NOT NULL DEFAULT 'sewa', -- 'kepemilikan', 'sewa', 'peralihan', 'pemeliharaan'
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

CREATE TABLE IF NOT EXISTS market_occupancies (
    id TEXT PRIMARY KEY,
    market_unit_id TEXT NOT NULL REFERENCES market_units(id),
    merchant_id TEXT NOT NULL REFERENCES merchants(id),
    start_date TEXT NOT NULL,
    end_date TEXT,
    billing_cycle TEXT DEFAULT 'bulanan', -- 'harian', 'bulanan', 'tahunan'
    rate_agreed REAL NOT NULL,
    status TEXT DEFAULT 'aktif', -- 'draft', 'aktif', 'berakhir', 'dibatalkan'
    agreement_number TEXT,
    deposit_amount REAL DEFAULT 0,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS charge_types (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL, -- 'Sewa Tempat', 'Retribusi Kebersihan', 'Retribusi Keamanan', 'Listrik', 'Air'
    default_amount REAL DEFAULT 0,
    category TEXT DEFAULT 'sewa'
);

CREATE TABLE IF NOT EXISTS market_charges (
    id TEXT PRIMARY KEY,
    occupancy_id TEXT REFERENCES market_occupancies(id),
    merchant_id TEXT NOT NULL REFERENCES merchants(id),
    market_unit_id TEXT REFERENCES market_units(id),
    charge_type_id TEXT NOT NULL REFERENCES charge_types(id),
    description TEXT NOT NULL,
    amount_due REAL NOT NULL,
    amount_paid REAL DEFAULT 0,
    due_date TEXT NOT NULL,
    period_label TEXT, -- e.g. 'Oktober 2026'
    status TEXT DEFAULT 'unpaid', -- 'unpaid', 'partial', 'paid', 'overdue'
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    merchant_id TEXT NOT NULL REFERENCES merchants(id),
    payment_date TEXT NOT NULL,
    amount REAL NOT NULL,
    method TEXT DEFAULT 'tunai', -- 'tunai', 'transfer', 'qris'
    reference_number TEXT UNIQUE NOT NULL,
    collected_by TEXT REFERENCES users(id),
    notes TEXT,
    idempotency_key TEXT UNIQUE,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payment_allocations (
    id TEXT PRIMARY KEY,
    payment_id TEXT NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    charge_id TEXT NOT NULL REFERENCES market_charges(id),
    amount REAL NOT NULL
);

-- ==========================================
-- MODUL 2: KETAHANAN PANGAN
-- ==========================================

CREATE TABLE IF NOT EXISTS food_programs (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    program_type TEXT NOT NULL, -- 'peternakan', 'pertanian', 'perikanan', 'kemitraan'
    description TEXT,
    budget_allocated REAL DEFAULT 0,
    start_date TEXT NOT NULL,
    end_date TEXT,
    status TEXT DEFAULT 'aktif', -- 'perencanaan', 'aktif', 'panen', 'selesai'
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS program_partners (
    id TEXT PRIMARY KEY,
    program_id TEXT NOT NULL REFERENCES food_programs(id),
    partner_name TEXT NOT NULL, -- e.g. 'Kelompok Tani Makmur', 'Kemitraan Ternak Berkah'
    leader_name TEXT NOT NULL,
    contact_phone TEXT,
    member_count INTEGER DEFAULT 1,
    village_rt_rw TEXT,
    initial_capital REAL DEFAULT 0,
    profit_share_bumdes_percent REAL DEFAULT 50,
    status TEXT DEFAULT 'aktif',
    notes TEXT
);

CREATE TABLE IF NOT EXISTS livestock_batches (
    id TEXT PRIMARY KEY,
    program_id TEXT NOT NULL REFERENCES food_programs(id),
    batch_code TEXT UNIQUE NOT NULL,
    livestock_type TEXT NOT NULL, -- 'kambing_etawa', 'domba_garut', 'sapi_potong', 'ayam_petelur'
    initial_count INTEGER NOT NULL,
    current_count INTEGER NOT NULL,
    birth_count INTEGER DEFAULT 0,
    death_count INTEGER DEFAULT 0,
    sold_count INTEGER DEFAULT 0,
    average_weight_kg REAL DEFAULT 0,
    purchase_cost REAL DEFAULT 0,
    notes TEXT,
    status TEXT DEFAULT 'aktif', -- 'aktif', 'selesai'
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS livestock_events (
    id TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL REFERENCES livestock_batches(id),
    event_date TEXT NOT NULL,
    event_type TEXT NOT NULL, -- 'pakan', 'kematian', 'kelahiran', 'kesehatan_vaksin', 'penimbangan', 'penjualan'
    count_change INTEGER DEFAULT 0,
    weight_kg REAL DEFAULT 0,
    cost_amount REAL DEFAULT 0,
    description TEXT NOT NULL,
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crop_cycles (
    id TEXT PRIMARY KEY,
    program_id TEXT NOT NULL REFERENCES food_programs(id),
    cycle_code TEXT UNIQUE NOT NULL,
    crop_name TEXT NOT NULL, -- 'Padi Ciherang', 'Jagung Manis', 'Cabai Rawit'
    land_area_ha REAL DEFAULT 0,
    planting_date TEXT NOT NULL,
    harvest_estimated_date TEXT,
    harvest_actual_date TEXT,
    expected_yield_kg REAL DEFAULT 0,
    actual_yield_kg REAL DEFAULT 0,
    cost_total REAL DEFAULT 0,
    status TEXT DEFAULT 'tanam', -- 'persiapan', 'tanam', 'perawatan', 'panen', 'selesai'
    notes TEXT
);

CREATE TABLE IF NOT EXISTS fish_batches (
    id TEXT PRIMARY KEY,
    program_id TEXT NOT NULL REFERENCES food_programs(id),
    pond_identifier TEXT NOT NULL, -- 'Kolam Bioflok A1', 'Kolam Tanah B2'
    species TEXT NOT NULL, -- 'Ikan Lele Mutiara', 'Ikan Nila Merah', 'Gurame'
    fingerlings_stocked INTEGER NOT NULL,
    current_estimate INTEGER NOT NULL,
    feed_consumed_kg REAL DEFAULT 0,
    stocking_date TEXT NOT NULL,
    harvest_estimated_date TEXT,
    status TEXT DEFAULT 'pemeliharaan' -- 'tebar', 'pemeliharaan', 'panen', 'selesai'
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    item_code TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- 'pakan', 'pupuk', 'benih', 'obat', 'hasil_panen'
    unit_of_measure TEXT NOT NULL, -- 'sak', 'kg', 'liter', 'ekor'
    unit_cost REAL DEFAULT 0,
    quantity_on_hand REAL DEFAULT 0,
    minimum_stock REAL DEFAULT 0,
    UNIQUE(business_unit_id, item_code)
);

CREATE TABLE IF NOT EXISTS inventory_movements (
    id TEXT PRIMARY KEY,
    item_id TEXT NOT NULL REFERENCES inventory_items(id),
    movement_date TEXT NOT NULL,
    movement_type TEXT NOT NULL, -- 'in', 'out', 'adjustment'
    quantity REAL NOT NULL,
    unit_price REAL DEFAULT 0,
    total_cost REAL DEFAULT 0,
    reference_type TEXT,
    reference_id TEXT,
    notes TEXT,
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS production_sales (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    program_id TEXT REFERENCES food_programs(id),
    sale_date TEXT NOT NULL,
    buyer_name TEXT NOT NULL,
    item_description TEXT NOT NULL,
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total_amount REAL NOT NULL,
    payment_status TEXT DEFAULT 'lunas', -- 'lunas', 'piutang'
    reference_number TEXT UNIQUE NOT NULL,
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    asset_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- 'tanah', 'gedung_pasar', 'kandang', 'kolam', 'mesin_alat', 'kendaraan'
    acquisition_date TEXT NOT NULL,
    acquisition_cost REAL NOT NULL,
    useful_life_months INTEGER DEFAULT 60,
    accumulated_depreciation REAL DEFAULT 0,
    current_value REAL NOT NULL,
    location TEXT,
    condition TEXT DEFAULT 'baik', -- 'baik', 'rusak_ringan', 'rusak_berat'
    notes TEXT
);

-- ==========================================
-- MODUL 3: AKUNTANSI TERPADU & KAS
-- ==========================================

CREATE TABLE IF NOT EXISTS chart_of_accounts (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    business_unit_id TEXT REFERENCES business_units(id), -- NULL = konsolidasian BUMDesa
    account_code TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_type TEXT NOT NULL, -- 'aset', 'kewajiban', 'ekuitas', 'pendapatan', 'beban'
    normal_balance TEXT NOT NULL, -- 'debit', 'credit'
    parent_id TEXT REFERENCES chart_of_accounts(id),
    is_active INTEGER DEFAULT 1,
    UNIQUE(organization_id, account_code)
);

CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    accounting_period_id TEXT NOT NULL REFERENCES accounting_periods(id),
    journal_number TEXT UNIQUE NOT NULL,
    journal_date TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT DEFAULT 'posted', -- 'draft', 'submitted', 'approved', 'posted', 'reversed'
    source_type TEXT DEFAULT 'manual', -- 'manual', 'pasar_pembayaran', 'panen_penjualan', 'pakan_beli', 'penyusutan'
    source_id TEXT,
    created_by TEXT REFERENCES users(id),
    approved_by TEXT REFERENCES users(id),
    posted_at TEXT DEFAULT (datetime('now')),
    reversed_by_id TEXT REFERENCES journal_entries(id),
    idempotency_key TEXT UNIQUE,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS journal_lines (
    id TEXT PRIMARY KEY,
    journal_entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES chart_of_accounts(id),
    description TEXT,
    debit REAL DEFAULT 0,
    credit REAL DEFAULT 0,
    business_unit_id TEXT REFERENCES business_units(id)
);

CREATE TABLE IF NOT EXISTS journal_templates (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    business_unit_id TEXT REFERENCES business_units(id),
    name TEXT NOT NULL,
    description TEXT,
    lines TEXT NOT NULL, -- JSON array of [{ account_id, description, debit, credit }]
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cash_accounts (
    id TEXT PRIMARY KEY,
    business_unit_id TEXT NOT NULL REFERENCES business_units(id),
    account_id TEXT NOT NULL REFERENCES chart_of_accounts(id),
    name TEXT NOT NULL,
    account_number TEXT,
    bank_name TEXT,
    current_balance REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    business_unit_id TEXT REFERENCES business_units(id),
    year INTEGER NOT NULL,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'aktif'
);

CREATE TABLE IF NOT EXISTS budget_lines (
    id TEXT PRIMARY KEY,
    budget_id TEXT NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES chart_of_accounts(id),
    budgeted_amount REAL DEFAULT 0,
    notes TEXT
);

-- ==========================================
-- MODUL 4: LAPORAN KEUANGAN & CALK
-- ==========================================

CREATE TABLE IF NOT EXISTS financial_reports (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    business_unit_id TEXT REFERENCES business_units(id), -- NULL = konsolidasian
    period_id TEXT NOT NULL REFERENCES accounting_periods(id),
    report_type TEXT NOT NULL, -- 'posisi_keuangan', 'laba_rugi', 'arus_kas', 'konsolidasi', 'kinerja_unit'
    version_number INTEGER DEFAULT 1,
    status TEXT DEFAULT 'draft', -- 'draft', 'review', 'approved', 'finalized'
    snapshot_at TEXT DEFAULT (datetime('now')),
    signed_by_director TEXT,
    signed_by_treasurer TEXT,
    signed_at TEXT,
    notes TEXT,
    document_hash TEXT -- sidik jari SHA-256 isi laporan (v1.4, idempotensi pengesahan)
);

CREATE TABLE IF NOT EXISTS calk_notes (
    id TEXT PRIMARY KEY,
    report_id TEXT NOT NULL REFERENCES financial_reports(id) ON DELETE CASCADE,
    note_code TEXT NOT NULL,
    category TEXT NOT NULL, -- 'gambaran_umum', 'kebijakan_akuntansi', 'penjelasan_akun', 'pengungkapan_lain'
    title TEXT NOT NULL,
    narrative TEXT NOT NULL,
    source_reference TEXT,
    order_index INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS calk_note_values (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES calk_notes(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    current_period_val REAL DEFAULT 0,
    prev_period_val REAL DEFAULT 0,
    notes TEXT
);

-- Pengaturan persentase alokasi SHU (v1.4.1). Satu baris id 'default';
-- bila belum ada, laporan memakai bawaan 35/20/25/10/10.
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

-- Override isi LPJ per periode (v1.4.2): Bab III, V, XII, XIII.
-- Menggantikan TAMPILAN angka/teks LPJ untuk periode tersebut; jurnal dan
-- data operasional tidak berubah. Hapus baris = kembali ke data sistem.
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

-- Bukti transaksi (struk/kuitansi) per jurnal (v1.4.3). File disimpan
-- sebagai BLOB agar ikut backup & restore database.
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
CREATE INDEX IF NOT EXISTS idx_journal_attachments_entry ON journal_attachments(journal_entry_id);

-- ==========================================
-- MODUL 5: PENGENDALIAN, AUDIT & SINKRONISASI
-- ==========================================

CREATE TABLE IF NOT EXISTS approvals (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL, -- 'journal_entry', 'financial_report', 'payment_reversal', 'disbursement'
    entity_id TEXT NOT NULL,
    requested_by TEXT NOT NULL REFERENCES users(id),
    approved_by TEXT REFERENCES users(id),
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    notes TEXT,
    requested_at TEXT DEFAULT (datetime('now')),
    decided_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT REFERENCES users(id),
    action TEXT NOT NULL, -- 'LOGIN', 'CREATE_PAYMENT', 'POST_JOURNAL', 'APPROVE_REPORT', 'IMPORT_DATA', 'UPDATE_SETTINGS'
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details TEXT,
    request_id TEXT,
    ip_address TEXT,
    occurred_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sync_outbox (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'sent', 'failed'
    retry_count INTEGER DEFAULT 0,
    last_error TEXT,
    idempotency_key TEXT UNIQUE,
    created_at TEXT DEFAULT (datetime('now')),
    sent_at TEXT
);

CREATE TABLE IF NOT EXISTS sync_conflicts (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    local_version TEXT NOT NULL,
    cloud_version TEXT NOT NULL,
    resolution_status TEXT DEFAULT 'pending', -- 'pending', 'resolved_local', 'resolved_cloud'
    resolved_by TEXT REFERENCES users(id),
    resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
    key TEXT PRIMARY KEY,
    route TEXT NOT NULL,
    response_body TEXT,
    status_code INTEGER DEFAULT 200,
    created_at TEXT DEFAULT (datetime('now'))
);

-- ==========================================
-- MODUL 6: PERSURATAN, PERJANJIAN & REGULASI
-- ==========================================

CREATE TABLE IF NOT EXISTS letter_templates (
    id TEXT PRIMARY KEY,
    template_code TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL, -- 'perjanjian_sewa', 'aturan_pedagang', 'perjanjian_jual_beli', 'kemitraan', 'surat_peringatan', 'bast'
    title TEXT NOT NULL,
    description TEXT,
    body_template TEXT NOT NULL,
    terms_template TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS legal_documents (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    business_unit_id TEXT REFERENCES business_units(id),
    document_number TEXT NOT NULL UNIQUE,
    document_type TEXT NOT NULL, -- 'perjanjian_sewa', 'aturan_pedagang', 'perjanjian_jual_beli', 'kemitraan', 'surat_peringatan', 'bast', 'sk_direktur', 'surat_tugas'
    title TEXT NOT NULL,
    first_party_name TEXT NOT NULL,
    first_party_role TEXT NOT NULL,
    second_party_name TEXT NOT NULL,
    second_party_id_number TEXT,
    second_party_phone TEXT,
    second_party_address TEXT,
    related_unit_code TEXT,
    effective_date TEXT NOT NULL,
    expiry_date TEXT,
    financial_value REAL DEFAULT 0,
    content TEXT NOT NULL,
    terms TEXT, -- JSON string or bullet points of rules/articles
    status TEXT DEFAULT 'draft', -- 'draft', 'diterbitkan', 'ditandatangani', 'kadaluarsa'
    signed_first_party INTEGER DEFAULT 0,
    signed_second_party INTEGER DEFAULT 0,
    created_by TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_legal_docs_type ON legal_documents(document_type);
CREATE INDEX IF NOT EXISTS idx_legal_docs_num ON legal_documents(document_number);
CREATE INDEX IF NOT EXISTS idx_legal_docs_status ON legal_documents(status);

-- INDEKS WAJIB UNTUK PERFORMA DAN KEANDALAN
CREATE INDEX IF NOT EXISTS idx_merchants_org ON merchants(organization_id);
CREATE INDEX IF NOT EXISTS idx_market_units_zone ON market_units(zone_id);
CREATE INDEX IF NOT EXISTS idx_market_units_code ON market_units(unit_code);
CREATE INDEX IF NOT EXISTS idx_market_charges_due ON market_charges(due_date, status);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(journal_date);
CREATE INDEX IF NOT EXISTS idx_journal_entries_unit ON journal_entries(business_unit_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_time ON audit_logs(occurred_at);
CREATE INDEX IF NOT EXISTS idx_sync_outbox_status ON sync_outbox(status);

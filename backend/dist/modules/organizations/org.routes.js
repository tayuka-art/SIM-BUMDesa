"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// Kolom organisasi yang boleh dikembalikan GET / (whitelist eksplisit,
// bukan SELECT *). Semua kolom ini dijamin ada oleh auto-migration di
// db/database.ts (schema.sql + ALTER TABLE pejabat/logo/tema) pada DB
// yang sudah ada; pada DB baru hasil seed, seed membuat ulang tabel dari
// schema.sql sehingga kolom ALTER bisa belum ada — karena itu SELECT
// hanya memakai kolom yang benar-benar ada (PRAGMA table_info) dan
// kolom yang belum ada dinormalisasi ke null, agar endpoint tidak 500.
const ORG_COLUMNS = [
    'id', 'name', 'organization_code', 'village_name', 'district_name',
    'regency_name', 'province_name', 'legal_identity_number', 'address',
    'phone', 'email', 'logo_bumdes_url', 'logo_desa_url',
    'theme_color', 'theme_mode',
    'leader_name',
    'director_name', 'director_title', 'director_nik', 'director_phone', 'director_sk',
    'secretary_name', 'secretary_title', 'secretary_nik', 'secretary_phone',
    'treasurer_name', 'treasurer_title', 'treasurer_nik', 'treasurer_phone', 'treasurer_reg_no',
    'advisor_name', 'advisor_title', 'supervisor_name', 'supervisor_title',
    'created_at', 'updated_at'
];
// Peran yang boleh melihat NIK & HP pejabat secara lengkap.
const FULL_OFFICER_DATA_ROLES = ['admin', 'direktur', 'bendahara'];
// Sensor NIK: 6 digit pertama + 8 bintang + 4 digit terakhir,
// mis. 3302151208850001 -> 330215********0001.
function maskNik(nik) {
    if (!nik)
        return nik ?? null;
    const s = String(nik);
    if (s.length >= 10)
        return s.slice(0, 6) + '********' + s.slice(-4);
    if (s.length > 4)
        return '*'.repeat(s.length - 4) + s.slice(-4);
    return '****';
}
// Get Organization Profile
router.get('/', auth_middleware_1.authMiddleware, (req, res) => {
    const existingCols = new Set(database_1.query.all(`PRAGMA table_info(organizations)`).map((c) => c.name));
    const cols = ORG_COLUMNS.filter((c) => existingCols.has(c));
    const org = database_1.query.get(`
    SELECT ${cols.join(', ')} FROM organizations LIMIT 1
  `);
    if (org) {
        for (const c of ORG_COLUMNS)
            if (!(c in org))
                org[c] = null;
    }
    // NIK disensor & HP pejabat disembunyikan untuk peran selain
    // admin/direktur/bendahara; ketiga peran itu tetap melihat lengkap.
    if (org && !FULL_OFFICER_DATA_ROLES.includes(req.user?.role || '')) {
        org.director_nik = maskNik(org.director_nik);
        org.secretary_nik = maskNik(org.secretary_nik);
        org.treasurer_nik = maskNik(org.treasurer_nik);
        org.director_phone = null;
        org.secretary_phone = null;
        org.treasurer_phone = null;
    }
    const businessUnits = database_1.query.all(`
    SELECT bu.*, 
      (SELECT COUNT(*) FROM market_units WHERE business_unit_id = bu.id) as totalMarketUnits,
      (SELECT COUNT(*) FROM food_programs WHERE business_unit_id = bu.id) as totalFoodPrograms
    FROM business_units bu
    WHERE bu.organization_id = ?
    ORDER BY bu.code ASC
  `, [org?.id || '']);
    const activePeriod = database_1.query.get(`
    SELECT * FROM accounting_periods 
    WHERE organization_id = ? AND is_closed = 0 
    ORDER BY start_date DESC LIMIT 1
  `, [org?.id || '']);
    res.json({
        organization: org,
        businessUnits,
        activePeriod
    });
});
// Update Organization Profile
router.put('/', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur'), (req, res) => {
    const { name, village_name, district_name, regency_name, province_name, legal_identity_number, address, phone, email, logo_bumdes_url, logo_desa_url, theme_color, theme_mode, 
    // Structural management officers
    director_name, director_title, director_nik, director_phone, director_sk, secretary_name, secretary_title, secretary_nik, secretary_phone, treasurer_name, treasurer_title, treasurer_nik, treasurer_phone, treasurer_reg_no, advisor_name, advisor_title, supervisor_name, supervisor_title, leader_name } = req.body;
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    if (!org)
        return res.status(404).json({ error: 'Organisasi belum dibuat' });
    const finalDirector = director_name || leader_name;
    const s = (val) => (val === undefined ? null : val);
    database_1.query.run(`
    UPDATE organizations
    SET name = COALESCE(?, name),
        village_name = COALESCE(?, village_name),
        district_name = COALESCE(?, district_name),
        regency_name = COALESCE(?, regency_name),
        province_name = COALESCE(?, province_name),
        legal_identity_number = COALESCE(?, legal_identity_number),
        address = COALESCE(?, address),
        phone = COALESCE(?, phone),
        email = COALESCE(?, email),
        logo_bumdes_url = COALESCE(?, logo_bumdes_url),
        logo_desa_url = COALESCE(?, logo_desa_url),
        theme_color = COALESCE(?, theme_color),
        theme_mode = COALESCE(?, theme_mode),
        director_name = COALESCE(?, director_name),
        director_title = COALESCE(?, director_title),
        director_nik = COALESCE(?, director_nik),
        director_phone = COALESCE(?, director_phone),
        director_sk = COALESCE(?, director_sk),
        secretary_name = COALESCE(?, secretary_name),
        secretary_title = COALESCE(?, secretary_title),
        secretary_nik = COALESCE(?, secretary_nik),
        secretary_phone = COALESCE(?, secretary_phone),
        treasurer_name = COALESCE(?, treasurer_name),
        treasurer_title = COALESCE(?, treasurer_title),
        treasurer_nik = COALESCE(?, treasurer_nik),
        treasurer_phone = COALESCE(?, treasurer_phone),
        treasurer_reg_no = COALESCE(?, treasurer_reg_no),
        advisor_name = COALESCE(?, advisor_name),
        advisor_title = COALESCE(?, advisor_title),
        supervisor_name = COALESCE(?, supervisor_name),
        supervisor_title = COALESCE(?, supervisor_title),
        leader_name = COALESCE(?, leader_name, ?),
        updated_at = datetime('now')
    WHERE id = ?
  `, [
        s(name), s(village_name), s(district_name), s(regency_name), s(province_name),
        s(legal_identity_number), s(address), s(phone), s(email),
        s(logo_bumdes_url), s(logo_desa_url), s(theme_color), s(theme_mode),
        s(finalDirector), s(director_title), s(director_nik), s(director_phone), s(director_sk),
        s(secretary_name), s(secretary_title), s(secretary_nik), s(secretary_phone),
        s(treasurer_name), s(treasurer_title), s(treasurer_nik), s(treasurer_phone), s(treasurer_reg_no),
        s(advisor_name), s(advisor_title), s(supervisor_name), s(supervisor_title),
        s(finalDirector), s(finalDirector),
        org.id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user.id, 'UPDATE_ORG', 'organizations', org.id, `Memperbarui profil BUMDesa, identitas legalitas, dan struktur pengurus resmi`);
    res.json({ message: 'Profil, logo, dan struktur pengurus BUMDesa berhasil diperbarui' });
});
// Update Theme and Aesthetic Color Preference
router.put('/theme', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur'), (req, res) => {
    const { theme_color, theme_mode } = req.body;
    const org = database_1.query.get('SELECT id FROM organizations LIMIT 1');
    if (!org)
        return res.status(404).json({ error: 'Organisasi belum dibuat' });
    database_1.query.run(`
    UPDATE organizations
    SET theme_color = COALESCE(?, theme_color),
        theme_mode = COALESCE(?, theme_mode),
        updated_at = datetime('now')
    WHERE id = ?
  `, [theme_color, theme_mode, org.id]);
    res.json({
        message: 'Pengaturan tema estetik berhasil disimpan',
        theme_color,
        theme_mode
    });
});
exports.default = router;

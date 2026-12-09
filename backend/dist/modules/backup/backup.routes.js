"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const node_sqlite_1 = require("node:sqlite");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
const dataDir = path_1.default.resolve(__dirname, '../../../../data');
const backupDir = path_1.default.join(dataDir, 'backups');
const dbPath = path_1.default.join(dataDir, 'bumdesa.db');
// Ensure backups directory exists
if (!fs_1.default.existsSync(backupDir)) {
    fs_1.default.mkdirSync(backupDir, { recursive: true });
}
const metadataFile = path_1.default.join(backupDir, 'metadata.json');
function getMetadata() {
    try {
        if (fs_1.default.existsSync(metadataFile)) {
            const content = fs_1.default.readFileSync(metadataFile, 'utf-8');
            return JSON.parse(content);
        }
    }
    catch (err) {
        console.error('Failed to read backup metadata:', err);
    }
    return {};
}
function saveMetadata(meta) {
    try {
        fs_1.default.writeFileSync(metadataFile, JSON.stringify(meta, null, 2), 'utf-8');
    }
    catch (err) {
        console.error('Failed to write backup metadata:', err);
    }
}
function formatBytes(bytes) {
    if (bytes === 0)
        return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
// 1. Get Database & Backup System Info
router.get('/info', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    try {
        // Flush WAL checkpoint to get clean size
        database_1.query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
        let dbSize = 0;
        if (fs_1.default.existsSync(dbPath)) {
            dbSize = fs_1.default.statSync(dbPath).size;
        }
        // Table counts
        const tables = database_1.query.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
        let totalRows = 0;
        const tableBreakdown = {};
        for (const t of tables) {
            try {
                const countRes = database_1.query.get(`SELECT count(*) as c FROM [${t.name}]`);
                const c = countRes?.c || 0;
                tableBreakdown[t.name] = c;
                totalRows += c;
            }
            catch (_) { }
        }
        // Scan backup folder
        const files = fs_1.default.readdirSync(backupDir).filter((f) => f.endsWith('.db') || f.endsWith('.json'));
        let latestBackupTime = null;
        let latestBackupFile = null;
        for (const file of files) {
            if (file === 'metadata.json')
                continue;
            const stat = fs_1.default.statSync(path_1.default.join(backupDir, file));
            if (!latestBackupTime || stat.mtime.toISOString() > latestBackupTime) {
                latestBackupTime = stat.mtime.toISOString();
                latestBackupFile = file;
            }
        }
        res.json({
            database: {
                path: dbPath,
                sizeBytes: dbSize,
                sizeFormatted: formatBytes(dbSize),
                tablesCount: tables.length,
                totalRows,
                walMode: true
            },
            counts: {
                merchants: tableBreakdown['merchants'] || 0,
                marketUnits: tableBreakdown['market_units'] || 0,
                payments: tableBreakdown['payments'] || 0,
                journalEntries: tableBreakdown['journal_entries'] || 0,
                accounts: tableBreakdown['chart_of_accounts'] || 0,
                livestockBatches: tableBreakdown['livestock_batches'] || 0,
                fishBatches: tableBreakdown['fish_batches'] || 0,
                cropCycles: tableBreakdown['crop_cycles'] || 0,
                auditLogs: tableBreakdown['audit_logs'] || 0,
                letters: tableBreakdown['legal_documents'] || 0
            },
            backups: {
                totalSnapshots: files.filter((f) => f !== 'metadata.json').length,
                latestBackupTime,
                latestBackupFile
            }
        });
    }
    catch (err) {
        console.error('Backup info error:', err);
        res.status(500).json({ error: 'Gagal mengambil informasi database: ' + err.message });
    }
});
// 2. List all backup snapshots in server
router.get('/list', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    try {
        const meta = getMetadata();
        const files = fs_1.default
            .readdirSync(backupDir)
            .filter((f) => (f.endsWith('.db') || f.endsWith('.json')) && f !== 'metadata.json');
        const result = files.map((filename) => {
            const fullPath = path_1.default.join(backupDir, filename);
            const stat = fs_1.default.statSync(fullPath);
            const stored = meta[filename];
            return {
                filename,
                type: filename.endsWith('.db') ? 'sqlite' : 'json',
                size: stat.size,
                sizeFormatted: formatBytes(stat.size),
                createdAt: stored?.createdAt || stat.mtime.toISOString(),
                author: stored?.author || 'Petugas BUMDesa',
                note: stored?.note || ''
            };
        });
        // Sort descending by date
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        res.json({ backups: result });
    }
    catch (err) {
        console.error('List backups error:', err);
        res.status(500).json({ error: 'Gagal membaca daftar file backup: ' + err.message });
    }
});
// 3. Create a new backup snapshot on server
router.post('/create', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    try {
        const { type = 'sqlite', note = '' } = req.body;
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        // Checkpoint WAL first
        database_1.query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
        const meta = getMetadata();
        const createdFiles = [];
        // Create SQLite .db backup
        if (type === 'sqlite' || type === 'all') {
            const dbFilename = `backup-bumdesa-${timestamp}.db`;
            const destPath = path_1.default.join(backupDir, dbFilename);
            fs_1.default.copyFileSync(dbPath, destPath);
            const stat = fs_1.default.statSync(destPath);
            meta[dbFilename] = {
                filename: dbFilename,
                type: 'sqlite',
                note: note || 'Snapshot Database SQLite Penuh',
                author: req.user?.fullName || req.user?.username || 'Administrator',
                createdAt: now.toISOString(),
                size: stat.size
            };
            createdFiles.push(dbFilename);
        }
        // Create Structured JSON backup
        if (type === 'json' || type === 'all') {
            const jsonFilename = `backup-bumdesa-${timestamp}.json`;
            const destPath = path_1.default.join(backupDir, jsonFilename);
            const tables = database_1.query.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
            const dumpData = {};
            let totalRowsDumped = 0;
            for (const t of tables) {
                const rows = database_1.query.all(`SELECT * FROM [${t.name}]`);
                dumpData[t.name] = rows;
                totalRowsDumped += rows.length;
            }
            const jsonContent = {
                system: 'Sistem Manajemen BUMDesa V1.0 (PWA Hybrid)',
                exportDate: now.toISOString(),
                author: req.user?.fullName || req.user?.username || 'Administrator',
                note: note || 'Ekspor Data Terstruktur JSON',
                totalTables: tables.length,
                totalRows: totalRowsDumped,
                data: dumpData
            };
            fs_1.default.writeFileSync(destPath, JSON.stringify(jsonContent, null, 2), 'utf-8');
            const stat = fs_1.default.statSync(destPath);
            meta[jsonFilename] = {
                filename: jsonFilename,
                type: 'json',
                note: note || 'Ekspor Data Terstruktur JSON',
                author: req.user?.fullName || req.user?.username || 'Administrator',
                createdAt: now.toISOString(),
                size: stat.size
            };
            createdFiles.push(jsonFilename);
        }
        saveMetadata(meta);
        // Audit Log
        (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_BACKUP', 'database', createdFiles.join(','), `Membuat backup database (${type}): ${note || 'Rutin'} [File: ${createdFiles.join(', ')}]`);
        res.json({
            success: true,
            message: `Berhasil membuat backup (${createdFiles.length} file tersimpan)`,
            files: createdFiles
        });
    }
    catch (err) {
        console.error('Create backup error:', err);
        res.status(500).json({ error: 'Gagal membuat backup: ' + err.message });
    }
});
// 4. Download a backup snapshot file
router.get('/download/:filename', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    try {
        const rawFilename = req.params.filename;
        // Prevent path traversal
        const cleanFilename = path_1.default.basename(rawFilename);
        const filePath = path_1.default.join(backupDir, cleanFilename);
        if (!fs_1.default.existsSync(filePath)) {
            return res.status(404).json({ error: 'File backup tidak ditemukan' });
        }
        res.download(filePath, cleanFilename);
    }
    catch (err) {
        console.error('Download backup error:', err);
        res.status(500).json({ error: 'Gagal mengunduh file backup: ' + err.message });
    }
});
// 5. Instant Live Download (Direct from active DB to client)
router.get('/export/instant', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    try {
        const format = req.query.format === 'json' ? 'json' : 'sqlite';
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10);
        database_1.query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
        if (format === 'sqlite') {
            const downloadName = `bumdesa-live-backup-${dateStr}.db`;
            res.setHeader('Content-Type', 'application/vnd.sqlite3');
            res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
            return res.sendFile(dbPath);
        }
        else {
            const downloadName = `bumdesa-export-${dateStr}.json`;
            const tables = database_1.query.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
            const dumpData = {};
            let totalRows = 0;
            for (const t of tables) {
                const rows = database_1.query.all(`SELECT * FROM [${t.name}]`);
                dumpData[t.name] = rows;
                totalRows += rows.length;
            }
            const payload = {
                system: 'Sistem Manajemen BUMDesa V1.0',
                exportDate: now.toISOString(),
                totalTables: tables.length,
                totalRows,
                data: dumpData
            };
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
            return res.send(JSON.stringify(payload, null, 2));
        }
    }
    catch (err) {
        console.error('Instant export error:', err);
        res.status(500).json({ error: 'Gagal mengunduh backup instan: ' + err.message });
    }
});
// 6. Delete a backup snapshot file
router.delete('/:filename', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur'), (req, res) => {
    try {
        const rawFilename = req.params.filename;
        const cleanFilename = path_1.default.basename(rawFilename);
        const filePath = path_1.default.join(backupDir, cleanFilename);
        if (!fs_1.default.existsSync(filePath)) {
            return res.status(404).json({ error: 'File backup tidak ditemukan' });
        }
        fs_1.default.unlinkSync(filePath);
        const meta = getMetadata();
        delete meta[cleanFilename];
        saveMetadata(meta);
        (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_BACKUP', 'database', cleanFilename, `Menghapus file cadangan snapshot: ${cleanFilename}`);
        res.json({ success: true, message: `File backup ${cleanFilename} berhasil dihapus` });
    }
    catch (err) {
        console.error('Delete backup error:', err);
        res.status(500).json({ error: 'Gagal menghapus file backup: ' + err.message });
    }
});
// 7. Upload external backup file into server
router.post('/upload', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    try {
        const { filename, contentBase64, note = 'Diunggah Manual' } = req.body;
        if (!filename || !contentBase64) {
            return res.status(400).json({ error: 'Nama file dan konten data wajib disertakan' });
        }
        const cleanFilename = path_1.default.basename(filename);
        if (!cleanFilename.endsWith('.db') && !cleanFilename.endsWith('.json')) {
            return res.status(400).json({ error: 'Format file tidak didukung. Harap gunakan file .db atau .json' });
        }
        const destPath = path_1.default.join(backupDir, cleanFilename);
        const buffer = Buffer.from(contentBase64, 'base64');
        fs_1.default.writeFileSync(destPath, buffer);
        const stat = fs_1.default.statSync(destPath);
        const meta = getMetadata();
        meta[cleanFilename] = {
            filename: cleanFilename,
            type: cleanFilename.endsWith('.db') ? 'sqlite' : 'json',
            note,
            author: req.user?.fullName || req.user?.username || 'Administrator',
            createdAt: new Date().toISOString(),
            size: stat.size
        };
        saveMetadata(meta);
        (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPLOAD_BACKUP', 'database', cleanFilename, `Mengunggah file backup eksternal: ${cleanFilename} (${formatBytes(stat.size)})`);
        res.json({
            success: true,
            message: `File backup ${cleanFilename} berhasil diunggah ke server`,
            filename: cleanFilename
        });
    }
    catch (err) {
        console.error('Upload backup error:', err);
        res.status(500).json({ error: 'Gagal mengunggah file backup: ' + err.message });
    }
});
// Helper to safely restore tables from parsed table dictionary
function restoreFromTableMap(tableData) {
    // Disable foreign keys temporarily for batch restore
    database_1.query.exec('PRAGMA foreign_keys = OFF;');
    try {
        return database_1.query.transaction(() => {
            const existingTables = database_1.query.all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
            const existingSet = new Set(existingTables.map((t) => t.name));
            let restoredTables = 0;
            let restoredRows = 0;
            for (const [tableName, rows] of Object.entries(tableData)) {
                if (!existingSet.has(tableName) || !Array.isArray(rows))
                    continue;
                // Clear existing table content
                database_1.query.run(`DELETE FROM [${tableName}]`);
                if (rows.length === 0) {
                    restoredTables++;
                    continue;
                }
                // Insert rows
                for (const row of rows) {
                    if (!row || typeof row !== 'object')
                        continue;
                    const keys = Object.keys(row);
                    if (keys.length === 0)
                        continue;
                    const cols = keys.map((k) => `[${k}]`).join(', ');
                    const placeholders = keys.map(() => '?').join(', ');
                    const values = keys.map((k) => row[k]);
                    database_1.query.run(`INSERT OR REPLACE INTO [${tableName}] (${cols}) VALUES (${placeholders})`, values);
                    restoredRows++;
                }
                restoredTables++;
            }
            return { restoredTables, restoredRows };
        });
    }
    finally {
        // Re-enable foreign keys and checkpoint
        database_1.query.exec('PRAGMA foreign_keys = ON;');
        database_1.query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    }
}
// 8. Restore database from snapshot or uploaded data
router.post('/restore', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur'), (req, res) => {
    try {
        const { filename, jsonData } = req.body;
        // 1. Create a Safety Snapshot before executing restore
        database_1.query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const safetyTimestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        const safetyFilename = `safety-pre-restore-${safetyTimestamp}.db`;
        const safetyPath = path_1.default.join(backupDir, safetyFilename);
        if (fs_1.default.existsSync(dbPath)) {
            fs_1.default.copyFileSync(dbPath, safetyPath);
            const meta = getMetadata();
            meta[safetyFilename] = {
                filename: safetyFilename,
                type: 'sqlite',
                note: 'Snapshot Keamanan Otomatis Sebelum Restore',
                author: 'Sistem Pengaman BUMDesa',
                createdAt: now.toISOString(),
                size: fs_1.default.statSync(safetyPath).size
            };
            saveMetadata(meta);
        }
        let restoreStats = { restoredTables: 0, restoredRows: 0 };
        // 2. Perform Restore based on source
        if (jsonData && typeof jsonData === 'object') {
            // Source is direct JSON data
            const dataMap = jsonData.data || jsonData;
            restoreStats = restoreFromTableMap(dataMap);
        }
        else if (filename) {
            const cleanFilename = path_1.default.basename(filename);
            const sourcePath = path_1.default.join(backupDir, cleanFilename);
            if (!fs_1.default.existsSync(sourcePath)) {
                return res.status(404).json({ error: 'File sumber backup tidak ditemukan di server' });
            }
            if (cleanFilename.endsWith('.json')) {
                const raw = fs_1.default.readFileSync(sourcePath, 'utf-8');
                const parsed = JSON.parse(raw);
                const dataMap = parsed.data || parsed;
                restoreStats = restoreFromTableMap(dataMap);
            }
            else if (cleanFilename.endsWith('.db')) {
                // Open source SQLite file and read each table
                const srcDb = new node_sqlite_1.DatabaseSync(sourcePath);
                try {
                    const srcTables = srcDb
                        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
                        .all();
                    const extractedData = {};
                    for (const t of srcTables) {
                        const rows = srcDb.prepare(`SELECT * FROM [${t.name}]`).all();
                        extractedData[t.name] = rows;
                    }
                    restoreStats = restoreFromTableMap(extractedData);
                }
                finally {
                    srcDb.close();
                }
            }
            else {
                return res.status(400).json({ error: 'Tipe file backup tidak didukung untuk pemulihan' });
            }
        }
        else {
            return res.status(400).json({ error: 'Harap tentukan nama file backup atau unggah data JSON' });
        }
        (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'RESTORE_DATABASE', 'database', filename || 'json_upload', `Memulihkan database BUMDesa dari backup (${restoreStats.restoredTables} tabel, ${restoreStats.restoredRows} baris). Safety snapshot tersimpan: ${safetyFilename}`);
        res.json({
            success: true,
            message: 'Database BUMDesa berhasil dipulihkan dengan aman',
            stats: restoreStats,
            safetyBackup: safetyFilename
        });
    }
    catch (err) {
        console.error('Restore database error:', err);
        res.status(500).json({ error: 'Gagal memulihkan database: ' + err.message });
    }
});
exports.default = router;

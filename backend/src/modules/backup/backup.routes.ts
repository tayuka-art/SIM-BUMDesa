import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import { query } from '../../db/database';
import { authMiddleware, requireRole } from '../../middleware/auth.middleware';
import { recordAuditLog } from '../../middleware/audit.middleware';

const router = Router();

const dataDir = path.resolve(__dirname, '../../../../data');
const backupDir = path.join(dataDir, 'backups');
const dbPath = path.join(dataDir, 'bumdesa.db');

// Ensure backups directory exists
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const metadataFile = path.join(backupDir, 'metadata.json');

interface BackupMeta {
  filename: string;
  type: 'sqlite' | 'json';
  note?: string;
  author?: string;
  createdAt: string;
  size: number;
}

function getMetadata(): Record<string, BackupMeta> {
  try {
    if (fs.existsSync(metadataFile)) {
      const content = fs.readFileSync(metadataFile, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Failed to read backup metadata:', err);
  }
  return {};
}

function saveMetadata(meta: Record<string, BackupMeta>) {
  try {
    fs.writeFileSync(metadataFile, JSON.stringify(meta, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write backup metadata:', err);
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 1. Get Database & Backup System Info
router.get('/info', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  try {
    // Flush WAL checkpoint to get clean size
    query.exec('PRAGMA wal_checkpoint(TRUNCATE);');

    let dbSize = 0;
    if (fs.existsSync(dbPath)) {
      dbSize = fs.statSync(dbPath).size;
    }

    // Table counts
    const tables = query.all<any>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    );

    let totalRows = 0;
    const tableBreakdown: Record<string, number> = {};

    for (const t of tables) {
      try {
        const countRes = query.get<any>(`SELECT count(*) as c FROM [${t.name}]`);
        const c = countRes?.c || 0;
        tableBreakdown[t.name] = c;
        totalRows += c;
      } catch (_) {}
    }

    // Scan backup folder
    const files = fs.readdirSync(backupDir).filter((f) => f.endsWith('.db') || f.endsWith('.json'));
    let latestBackupTime: string | null = null;
    let latestBackupFile: string | null = null;

    for (const file of files) {
      if (file === 'metadata.json') continue;
      const stat = fs.statSync(path.join(backupDir, file));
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
  } catch (err: any) {
    console.error('Backup info error:', err);
    res.status(500).json({ error: 'Gagal mengambil informasi database: ' + err.message });
  }
});

// 2. List all backup snapshots in server
router.get('/list', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  try {
    const meta = getMetadata();
    const files = fs
      .readdirSync(backupDir)
      .filter((f) => (f.endsWith('.db') || f.endsWith('.json')) && f !== 'metadata.json');

    const result = files.map((filename) => {
      const fullPath = path.join(backupDir, filename);
      const stat = fs.statSync(fullPath);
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
  } catch (err: any) {
    console.error('List backups error:', err);
    res.status(500).json({ error: 'Gagal membaca daftar file backup: ' + err.message });
  }
});

// 3. Create a new backup snapshot on server
router.post(
  '/create',
  authMiddleware,
  requireRole('admin', 'direktur', 'bendahara'),
  (req: Request, res: Response) => {
    try {
      const { type = 'sqlite', note = '' } = req.body;
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(
        now.getHours()
      )}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

      // Checkpoint WAL first
      query.exec('PRAGMA wal_checkpoint(TRUNCATE);');

      const meta = getMetadata();
      const createdFiles: string[] = [];

      // Create SQLite .db backup
      if (type === 'sqlite' || type === 'all') {
        const dbFilename = `backup-bumdesa-${timestamp}.db`;
        const destPath = path.join(backupDir, dbFilename);
        fs.copyFileSync(dbPath, destPath);

        const stat = fs.statSync(destPath);
        meta[dbFilename] = {
          filename: dbFilename,
          type: 'sqlite',
          note: note || 'Snapshot Database SQLite Penuh',
          author: (req.user as any)?.fullName || (req.user as any)?.username || 'Administrator',
          createdAt: now.toISOString(),
          size: stat.size
        };
        createdFiles.push(dbFilename);
      }

      // Create Structured JSON backup
      if (type === 'json' || type === 'all') {
        const jsonFilename = `backup-bumdesa-${timestamp}.json`;
        const destPath = path.join(backupDir, jsonFilename);

        const tables = query.all<any>(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        );
        const dumpData: Record<string, any[]> = {};
        let totalRowsDumped = 0;

        for (const t of tables) {
          const rows = query.all<any>(`SELECT * FROM [${t.name}]`);
          dumpData[t.name] = rows;
          totalRowsDumped += rows.length;
        }

        const jsonContent = {
          system: 'Sistem Manajemen BUMDesa V1.0 (PWA Hybrid)',
          exportDate: now.toISOString(),
          author: (req.user as any)?.fullName || (req.user as any)?.username || 'Administrator',
          note: note || 'Ekspor Data Terstruktur JSON',
          totalTables: tables.length,
          totalRows: totalRowsDumped,
          data: dumpData
        };

        fs.writeFileSync(destPath, JSON.stringify(jsonContent, null, 2), 'utf-8');
        const stat = fs.statSync(destPath);

        meta[jsonFilename] = {
          filename: jsonFilename,
          type: 'json',
          note: note || 'Ekspor Data Terstruktur JSON',
          author: (req.user as any)?.fullName || (req.user as any)?.username || 'Administrator',
          createdAt: now.toISOString(),
          size: stat.size
        };
        createdFiles.push(jsonFilename);
      }

      saveMetadata(meta);

      // Audit Log
      recordAuditLog(
        (req.user as any)?.id || null,
        'CREATE_BACKUP',
        'database',
        createdFiles.join(','),
        `Membuat backup database (${type}): ${note || 'Rutin'} [File: ${createdFiles.join(', ')}]`
      );

      res.json({
        success: true,
        message: `Berhasil membuat backup (${createdFiles.length} file tersimpan)`,
        files: createdFiles
      });
    } catch (err: any) {
      console.error('Create backup error:', err);
      res.status(500).json({ error: 'Gagal membuat backup: ' + err.message });
    }
  }
);

// 4. Download a backup snapshot file
router.get('/download/:filename', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  try {
    const rawFilename = req.params.filename;
    // Prevent path traversal
    const cleanFilename = path.basename(rawFilename);
    const filePath = path.join(backupDir, cleanFilename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File backup tidak ditemukan' });
    }

    res.download(filePath, cleanFilename);
  } catch (err: any) {
    console.error('Download backup error:', err);
    res.status(500).json({ error: 'Gagal mengunduh file backup: ' + err.message });
  }
});

// 5. Instant Live Download (Direct from active DB to client)
router.get('/export/instant', authMiddleware, requireRole('admin', 'direktur', 'bendahara'), (req: Request, res: Response) => {
  try {
    const format = req.query.format === 'json' ? 'json' : 'sqlite';
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);

    query.exec('PRAGMA wal_checkpoint(TRUNCATE);');

    if (format === 'sqlite') {
      const downloadName = `bumdesa-live-backup-${dateStr}.db`;
      res.setHeader('Content-Type', 'application/vnd.sqlite3');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      return res.sendFile(dbPath);
    } else {
      const downloadName = `bumdesa-export-${dateStr}.json`;
      const tables = query.all<any>(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      const dumpData: Record<string, any[]> = {};
      let totalRows = 0;

      for (const t of tables) {
        const rows = query.all<any>(`SELECT * FROM [${t.name}]`);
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
  } catch (err: any) {
    console.error('Instant export error:', err);
    res.status(500).json({ error: 'Gagal mengunduh backup instan: ' + err.message });
  }
});

// 6. Delete a backup snapshot file
router.delete(
  '/:filename',
  authMiddleware,
  requireRole('admin', 'direktur'),
  (req: Request, res: Response) => {
    try {
      const rawFilename = req.params.filename;
      const cleanFilename = path.basename(rawFilename);
      const filePath = path.join(backupDir, cleanFilename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'File backup tidak ditemukan' });
      }

      fs.unlinkSync(filePath);

      const meta = getMetadata();
      delete meta[cleanFilename];
      saveMetadata(meta);

      recordAuditLog(
        (req.user as any)?.id || null,
        'DELETE_BACKUP',
        'database',
        cleanFilename,
        `Menghapus file cadangan snapshot: ${cleanFilename}`
      );

      res.json({ success: true, message: `File backup ${cleanFilename} berhasil dihapus` });
    } catch (err: any) {
      console.error('Delete backup error:', err);
      res.status(500).json({ error: 'Gagal menghapus file backup: ' + err.message });
    }
  }
);

// 7. Upload external backup file into server
router.post(
  '/upload',
  authMiddleware,
  requireRole('admin', 'direktur', 'bendahara'),
  (req: Request, res: Response) => {
    try {
      const { filename, contentBase64, note = 'Diunggah Manual' } = req.body;
      if (!filename || !contentBase64) {
        return res.status(400).json({ error: 'Nama file dan konten data wajib disertakan' });
      }

      const cleanFilename = path.basename(filename);
      if (!cleanFilename.endsWith('.db') && !cleanFilename.endsWith('.json')) {
        return res.status(400).json({ error: 'Format file tidak didukung. Harap gunakan file .db atau .json' });
      }

      const destPath = path.join(backupDir, cleanFilename);
      const buffer = Buffer.from(contentBase64, 'base64');
      fs.writeFileSync(destPath, buffer);

      const stat = fs.statSync(destPath);
      const meta = getMetadata();
      meta[cleanFilename] = {
        filename: cleanFilename,
        type: cleanFilename.endsWith('.db') ? 'sqlite' : 'json',
        note,
        author: (req.user as any)?.fullName || (req.user as any)?.username || 'Administrator',
        createdAt: new Date().toISOString(),
        size: stat.size
      };
      saveMetadata(meta);

      recordAuditLog(
        (req.user as any)?.id || null,
        'UPLOAD_BACKUP',
        'database',
        cleanFilename,
        `Mengunggah file backup eksternal: ${cleanFilename} (${formatBytes(stat.size)})`
      );

      res.json({
        success: true,
        message: `File backup ${cleanFilename} berhasil diunggah ke server`,
        filename: cleanFilename
      });
    } catch (err: any) {
      console.error('Upload backup error:', err);
      res.status(500).json({ error: 'Gagal mengunggah file backup: ' + err.message });
    }
  }
);

// Helper to safely restore tables from parsed table dictionary
function restoreFromTableMap(tableData: Record<string, any[]>): { restoredTables: number; restoredRows: number } {
  // Disable foreign keys temporarily for batch restore
  query.exec('PRAGMA foreign_keys = OFF;');

  try {
    return query.transaction(() => {
      const existingTables = query.all<any>(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      const existingSet = new Set(existingTables.map((t) => t.name));

      let restoredTables = 0;
      let restoredRows = 0;

      for (const [tableName, rows] of Object.entries(tableData)) {
        if (!existingSet.has(tableName) || !Array.isArray(rows)) continue;

        // Clear existing table content
        query.run(`DELETE FROM [${tableName}]`);

        if (rows.length === 0) {
          restoredTables++;
          continue;
        }

        // Insert rows
        for (const row of rows) {
          if (!row || typeof row !== 'object') continue;
          const keys = Object.keys(row);
          if (keys.length === 0) continue;

          const cols = keys.map((k) => `[${k}]`).join(', ');
          const placeholders = keys.map(() => '?').join(', ');
          const values = keys.map((k) => row[k]);

          query.run(`INSERT OR REPLACE INTO [${tableName}] (${cols}) VALUES (${placeholders})`, values);
          restoredRows++;
        }
        restoredTables++;
      }

      return { restoredTables, restoredRows };
    });
  } finally {
    // Re-enable foreign keys and checkpoint
    query.exec('PRAGMA foreign_keys = ON;');
    query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  }
}

// 8. Restore database from snapshot or uploaded data
router.post(
  '/restore',
  authMiddleware,
  requireRole('admin', 'direktur'),
  (req: Request, res: Response) => {
    try {
      const { filename, jsonData } = req.body;

      // 1. Create a Safety Snapshot before executing restore
      query.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const safetyTimestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(
        now.getHours()
      )}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
      const safetyFilename = `safety-pre-restore-${safetyTimestamp}.db`;
      const safetyPath = path.join(backupDir, safetyFilename);

      if (fs.existsSync(dbPath)) {
        fs.copyFileSync(dbPath, safetyPath);
        const meta = getMetadata();
        meta[safetyFilename] = {
          filename: safetyFilename,
          type: 'sqlite',
          note: 'Snapshot Keamanan Otomatis Sebelum Restore',
          author: 'Sistem Pengaman BUMDesa',
          createdAt: now.toISOString(),
          size: fs.statSync(safetyPath).size
        };
        saveMetadata(meta);
      }

      let restoreStats = { restoredTables: 0, restoredRows: 0 };

      // 2. Perform Restore based on source
      if (jsonData && typeof jsonData === 'object') {
        // Source is direct JSON data
        const dataMap = jsonData.data || jsonData;
        restoreStats = restoreFromTableMap(dataMap);
      } else if (filename) {
        const cleanFilename = path.basename(filename);
        const sourcePath = path.join(backupDir, cleanFilename);

        if (!fs.existsSync(sourcePath)) {
          return res.status(404).json({ error: 'File sumber backup tidak ditemukan di server' });
        }

        if (cleanFilename.endsWith('.json')) {
          const raw = fs.readFileSync(sourcePath, 'utf-8');
          const parsed = JSON.parse(raw);
          const dataMap = parsed.data || parsed;
          restoreStats = restoreFromTableMap(dataMap);
        } else if (cleanFilename.endsWith('.db')) {
          // Open source SQLite file and read each table
          const srcDb = new DatabaseSync(sourcePath);
          try {
            const srcTables = srcDb
              .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
              .all() as any[];

            const extractedData: Record<string, any[]> = {};
            for (const t of srcTables) {
              const rows = srcDb.prepare(`SELECT * FROM [${t.name}]`).all() as any[];
              extractedData[t.name] = rows;
            }

            restoreStats = restoreFromTableMap(extractedData);
          } finally {
            srcDb.close();
          }
        } else {
          return res.status(400).json({ error: 'Tipe file backup tidak didukung untuk pemulihan' });
        }
      } else {
        return res.status(400).json({ error: 'Harap tentukan nama file backup atau unggah data JSON' });
      }

      recordAuditLog(
        (req.user as any)?.id || null,
        'RESTORE_DATABASE',
        'database',
        filename || 'json_upload',
        `Memulihkan database BUMDesa dari backup (${restoreStats.restoredTables} tabel, ${restoreStats.restoredRows} baris). Safety snapshot tersimpan: ${safetyFilename}`
      );

      res.json({
        success: true,
        message: 'Database BUMDesa berhasil dipulihkan dengan aman',
        stats: restoreStats,
        safetyBackup: safetyFilename
      });
    } catch (err: any) {
      console.error('Restore database error:', err);
      res.status(500).json({ error: 'Gagal memulihkan database: ' + err.message });
    }
  }
);

export default router;

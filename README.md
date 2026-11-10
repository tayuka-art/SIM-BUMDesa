# SISTEM MANAJEMEN BUMDesa V1.0 (MVP Operasional)
**Aplikasi Web Responsif & PWA Hybrid Terpadu: Pasar Desa, Ketahanan Pangan, dan Akuntansi SAK Entitas Privat**

Aplikasi ini dibangun berdasarkan **Blueprint Sistem Manajemen BUMDesa V1.0** dengan prinsip satu sistem terintegrasi untuk mengelola berbagai unit usaha desa tanpa menghilangkan rincian masing-masing unit usaha serta konsolidasi otomatis di tingkat BUMDesa.

---

## 🌟 Fitur Utama & Modul Sistem

### 1. 🏪 Manajemen Pasar Desa (151–500 Unit)
- **Denah Pasar Interaktif (Interactive SVG Map)**: Visualisasi real-time 220 unit tempat usaha (40 Kios Kuliner & Sembako, 60 Los Pakaian, 50 Los Basah Ikan/Daging, 70 Lapak Sayur/Buah) dengan status warna:
  - 🟢 **Terisi** (Aktif disewa)
  - 🔴 **Menunggak** (Tagihan jatuh tempo)
  - 🔵 **Tersedia** (Siap disewakan)
  - 🟡 **Pemeliharaan** (Renovasi fisik)
- **Data Pedagang & Hunian**: Manajemen 65 pedagang lengkap dengan NIK KTP, kontak WhatsApp, riwayat kontrak sewa, dan nomor perjanjian SPK.
- **Penerimaan Pembayaran Lapangan**: Pembayaran sewa bulanan dan retribusi via Tunai, Transfer Bank, atau QRIS dengan nomor kwitansi sah otomatis.
- **Rekap Tunggakan**: Pemantauan tagihan tertunggak dan integrasi tautan langsung ke WhatsApp pedagang.

### 2. 🌾 Sentra Ketahanan Pangan Terpadu
- **Peternakan Kambing Etawa**: Pemantauan batch ternak (40 populasi, angka kelahiran, angka kematian/mortalitas, bobot timbang 38.5 kg), buku harian pakan konsentrat & silase, serta vaksinasi.
- **Perikanan Bioflok**: 8 kolam terpal bulat lele mutiara dan nila merah, estimasi populasi, dan konsumsi pakan.
- **Pertanian Padi Organik**: Siklus tanam sawah kas desa seluas 3 hektar dengan pupuk kompos lokal.
- **Kemitraan Modal Kelompok**: Kemitraan bergulir Kelompok Peternak Berkah Mendo dengan bagi hasil 50% BUMDesa.
- **Persediaan & Penjualan Panen**: Stok pakan/pupuk/benih dan faktur penjualan panen ke pedagang pasar desa.

### 3. ⚖️ Akuntansi Terpadu (Double-Entry Bookkeeping)
- **Bagan Akun (COA)**: Standar SAK Entitas Privat & PP 11/2021 (1. Aset, 2. Kewajiban, 3. Ekuitas, 4. Pendapatan, 5. Beban).
- **Jurnal Umum Ganda**: Validasi ketat bahwa **Total Debit = Total Kredit harus 100% seimbang** sebelum dapat diposting.
- **Aturan Jurnal Pembalik (Reversal)**: Transaksi yang sudah diposting tidak dapat diubah/dihapus sembarangan; koreksi pembukuan wajib menggunakan Jurnal Pembalik otomatis.
- **Buku Besar (General Ledger)**: Saldo berjalan (running balance) kronologis per akun.
- **Neraca Saldo (Trial Balance)**: Verifikasi keseimbangan debit vs kredit seluruh akun.
- **Kas Register & Rekening Bank**: Buku kas harian pasar, kas pangan, dan rekening giro bank BPD BUMDesa.

### 4. 📄 Laporan Keuangan & Catatan atas Laporan Keuangan (CALK)
- **Laporan Posisi Keuangan (Neraca)**: Aset Lancar, Aset Tetap, Kewajiban, Ekuitas, dan Laba Bersih Tahun Berjalan.
- **Laporan Laba Rugi Komprehensif**: Rincian pendapatan dan beban operasional per unit usaha & konsolidasi BUMDesa.
- **Laporan Arus Kas**: Metode langsung (Aktivitas Operasi, Investasi, Pendanaan).
- **Catatan atas Laporan Keuangan (CALK)**:
  1. Gambaran Umum & Legalitas Kemenkumham BUMDesa (PP 11/2021 & Permendesa 3/2021).
  2. Ikhtisar Kebijakan Akuntansi Penting (SAK Entitas Privat, basis akrual, metode FIFO).
  3. Penjelasan Rincian Pos Tersambung Otomatis dengan Angka Buku Besar.
  4. Pengungkapan Kemitraan Ketahanan Pangan & Kepatuhan Hukum.
  - Tanda tangan digital Direktur dan Bendahara / Akuntan.
  - Format siap cetak resmi (`window.print()`).

### 5. 📱 Progressive Web App (PWA) Hybrid & Mode Offline
- **Mobile-First Touch Target**: Dirancang nyaman digunakan di smartphone petugas lapangan pasar dan pengelola kandang ternak dengan navigasi bilah bawah (*mobile bottom nav*).
- **Offline Outbox Queue**: Saat sinyal internet terputus, petugas tetap dapat menginput pembayaran atau kegiatan ternak ke dalam draft lokal perangkat.
- **Idempotency Keys**: Mencegah transaksi ganda (*double billing / double payment*) saat koneksi internet pulih kembali.

### 6. 📥 Impor Data Excel / CSV
- Unggah data massal pedagang dan tempat usaha dengan pratinjau live, validasi struktur kolom, dan deteksi duplikasi NIK KTP / kode kios.
- Unduh template CSV resmi untuk kemudahan migrasi data awal.

### 7. 💾 Backup & Pemulihan Data (Database & Disaster Recovery)
- **Pencadangan Database SQLite Penuh (`.db`)**: Cadangkan kondisi seluruh sistem biner SQLite termasuk seluruh indeks dan integritas data.
- **Ekspor Snapshot JSON Terstruktur (`.json`)**: Format universal terbuka untuk audit, transfer data, dan interoperabilitas antar perangkat.
- **Auto Safety Snapshot**: Sistem otomatis membuat salinan pengaman darurat sesaat sebelum operasi *restore* dijalankan.
- **Manajemen Snapshot di Server & Unduh Langsung**: Buat snapshot terjadwal di folder server (`data/backups/`) dan unduh ke perangkat lokal.
- **Konfirmasi Ganda Pemulihan Data**: Mencegah salah klik dan kehilangan data operasional dengan verifikasi kata kunci.

### 8. 🛡️ Keamanan, RBAC & Jejak Audit (Audit Trail)
- **6 Peran Pengguna (User Personas)**:
  1. **Direktur**: Pemantauan kinerja seluruh unit dan pengesahan laporan keuangan.
  2. **Bendahara**: Pengelolaan jurnal, buku besar, neraca saldo, kas, dan CALK.
  3. **Petugas Pasar**: Pencatatan pedagang, denah pasar, tagihan dan penerimaan sewa.
  4. **Pengelola Pangan**: Input ternak, pakan, bibit kolam, dan hasil panen.
  5. **Pengawas / BPD**: Pemeriksaan audit log, kepatuhan, dan verifikasi.
  6. **Administrator**: Pengaturan sistem, hak akses, dan manajemen teknis.
- **Fitur Persona Switcher**: Memudahkan penguji/evaluator berganti peran pengguna seketika dari navbar atas atau halaman login.
- **Audit Logs**: Rekaman lengkap setiap tindakan pengguna (waktu, aktor, peran, aksi, entitas, rincian perubahan).

---

## 🚀 Panduan Menjalankan Aplikasi

Aplikasi dapat dijalankan secara instan di lingkungan lokal:

### Akses Cepat yang Sedang Berjalan:
- **Aplikasi Fullstack PWA**: [http://localhost:5000](http://localhost:5000)
- **Frontend Dev Server (Vite HMR)**: [http://localhost:5173](http://localhost:5173)
- **Backend REST API**: [http://localhost:5000/api](http://localhost:5000/api)

### Kredensial Login Pengguna (Demo):
Password default seluruh akun: `bumdesa123`
| Username | Peran (Persona) | Nama Lengkap |
|---|---|---|
| `direktur` | Direktur BUMDesa | H. Rahmat Hidayat |
| `bendahara` | Bendahara / Akuntan | Siti Nurhaliza, S.Ak. |
| `petugas_pasar` | Petugas Lapangan Pasar | Joko Prasetyo |
| `pengelola_pangan`| Pengelola Ketahanan Pangan | Wayan Sukarta |
| `pengawas` | Badan Pengawas Desa | Drs. Suparno, M.M. |
| `admin` | Administrator Sistem | Bambang Sutrisno |

*(Tersedia tombol pintas "Uji Coba Cepat Berdasarkan Peran" di halaman login untuk langsung masuk tanpa perlu mengetik).*

---

## 🛠️ Perintah CLI (Scripts)

```bash
# Menjalankan Backend API Server
npm run dev:backend

# Menjalankan Frontend Vite Server
npm run dev:frontend

# Melakukan Kompilasi Produksi
npm run build

# Menjalankan Ulang Migrasi Skema & Seeder Data
npm run seed
```

---

## 🏛️ Kepatuhan Regulasi & Standar
- **PP No. 11 Tahun 2021 tentang BUM Desa**: Memenuhi Pasal 58 terkait laporan posisi keuangan, laba rugi, penjelasan pos laporan, dan konsolidasi tahunan.
- **Permendesa PDTT No. 3 Tahun 2021**: Tata kelola administrasi dan pencatatan unit usaha BUMDesa.
- **SAK Entitas Privat / SAK EMKM**: Bagan akun baku, pencatatan berpasangan seimbang, dan struktur 4 bagian CALK.
- **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**: Pembatasan akses NIK, isolasi sesi pengguna, dan pencatatan jejak audit.

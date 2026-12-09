# Perbaikan Laporan & CALK — SIM-BUMDesa V1.4.5

Paket kumulatif (mencakup v1.1, v1.2, v1.2.2, v1.3, v1.4, v1.4.1, v1.4.2, v1.4.3, v1.4.4).
Terapkan dengan mengekstrak isi ZIP menimpa folder aplikasi Anda, lalu
klik `instal.bat` sekali. Database Anda TIDAK ikut di ZIP dan TIDAK
berubah isinya. Backup dulu lewat menu Backup Data sebelum upgrade.

## Yang baru di v1.4.5 — Perbaikan temuan audit P0 + P1

Audit menyeluruh 8 Desember 2026 menemukan mesin akuntansi dan laporan
inti sehat, tetapi ada 4 temuan prioritas tertinggi (P0) dan 5 temuan
prioritas menengah (P1). Semuanya diperbaiki di versi ini.

### P0 — harus diperbaiki dulu

- **Route API tak dikenal tidak lagi menggantung.** Sebelumnya
  `/api/unknown-xyz`, `/api/imports/templates`, `/api/sync/outbox`,
  dan sejenisnya timeout tanpa jawaban. Sekarang mengembalikan
  404 JSON dengan cepat.
- **Unduh backup dibatasi peran.** Sebelumnya peran rendah bisa
  mengunduh database lengkap. Sekarang `GET /backup/info`, `/list`,
  `/download/:filename`, dan `/export/instant` hanya untuk
  admin/direktur/bendahara; peran lain mendapat 403.
- **Tulis Pangan dan sebagian Pasar dibatasi peran.** Sebelumnya
  petugas lapangan bisa membuat program pangan. Sekarang route tulis
  Pangan hanya untuk admin/direktur/bendahara/pengelola_pangan,
  route tulis Pasar untuk admin/direktur/bendahara/petugas_pasar
  (layout/batch hanya admin/direktur/bendahara), `PUT /theme` hanya
  admin/direktur, `POST /imports/preview` dan `POST /sync/push`
  dibatasi peran yang sesuai.
- **LPJ Semester II seimbang.** Sebelumnya selisih Rp1.717.000
  (laba Semester I). Sekarang total ekuitas dihitung dari laba
  kumulatif 1 Januari s.d. akhir periode: Semester II 2026
  347.343.000 = kewajiban 15.575.000 + ekuitas 331.768.000.
  Tahunan dan Semester I tetap seimbang.

### P1

- **Logo tidak lagi membengkak di laporan.** Logo base64 sekitar
  1,7 MB dihapus dari respons Neraca, Laba Rugi, Arus Kas, LPJ,
  CALK, Buku Besar, dan Neraca Saldo. Neraca kini sekitar 16 KB,
  Laba Rugi sekitar 15 KB, Arus Kas sekitar 2 KB, LPJ sekitar 37 KB.
  Logo tetap tampil lewat endpoint organisasi.
- **Pedagang bisa diedit dan dihapus.** Tambah `PUT` dan `DELETE
  /market/merchants/:id` beserta tombol Edit/Hapus di halaman
  Pedagang (hanya admin/direktur/bendahara/petugas_pasar).
  Hapus ditolak bila pedagang masih punya okupansi aktif atau
  tagihan belum lunas.
- **NIK dan HP pejabat disensor untuk peran rendah.** Berlaku di
  endpoint organisasi, pejabat LPJ, dan objek organisasi pada
  semua laporan (Neraca, Laba Rugi, Arus Kas, LPJ, CALK, Buku
  Besar, Neraca Saldo). Admin/direktur/bendahara tetap melihat
  lengkap; peran lain melihat NIK tersensor dan HP dikosongkan.
- **`instal.bat` membangun backend.** Label menjadi V1.4.5 dan
  ada langkah build backend setelah instal dependensi, agar
  `backend/dist` tidak kedaluwarsa lagi.
- **Template impor butuh login.** `GET /imports/templates/:type`
  kini memakai auth; tanpa token 401. Tipe yang dikenal:
  `merchants` dan `units`.

### Perbaikan seed instal baru

- Tabel organisasi di `schema.sql` dan jaring pengaman ALTER di
  `seed.ts` sudah dilengkapi kolom pejabat/logo/tema, sehingga
  instal baru tidak lagi kekurangan kolom dan `GET /api/organization`
  tidak 500 di database baru.

### Catatan

- `/api/auth/personas` tetap publik tanpa token dan hanya
  mengembalikan username + peran (untuk layar login). Ini risiko
  rendah yang didokumentasikan, bukan lupa diperbaiki.
- Dua utang negatif (2.1.01.04 -Rp100.000 dan 2.1.01.06 -Rp63.000)
  TIDAK diubah di versi ini. Itu masalah data dan masih menunggu
  konfirmasi bendahara; jangan buat jurnal koreksi sepihak.
- SHU tetap 35/20/25/10/10 bila tidak diubah di Pengaturan.

## Cara upgrade dari v1.4.4

1. Backup dulu lewat menu Backup Data.
2. Ekstrak ZIP v1.4.5 menimpa folder lama, JANGAN hapus folder
   `data/` dan file `backend/.env`.
3. Klik `instal.bat` sekali, tunggu sampai selesai.
4. Login seperti biasa dan cek satu hal yang terlihat: buka
   Neraca, lalu buka Pedagang — tombol Edit/Hapus harus ada
   untuk peran yang berwenang.

# Perbaikan Laporan & CALK — SIM-BUMDesa V1.4.4

Paket kumulatif (mencakup v1.1, v1.2, v1.2.2, v1.3, v1.4, v1.4.1, v1.4.2, v1.4.3).
Terapkan dengan mengekstrak isi ZIP menimpa folder aplikasi Anda, lalu
klik `instal.bat` sekali. Database Anda TIDAK ikut di ZIP dan TIDAK
berubah isinya.

## Yang baru di v1.4.4 — Tombol Informasi "i" di semua menu & form

Setiap halaman dan form penting kini punya tombol informasi berupa
huruf "i" di dalam lingkaran biru. Klik tombol itu untuk membaca
panduan penggunaan dan aturan pengisiannya.

- **Tombol "i" di header atas (semua halaman):** ada di bar atas,
  di samping tombol tema. Isinya mengikuti halaman yang sedang
  dibuka — mis. di Jurnal Umum muncul panduan jurnal, di LPJ muncul
  panduan LPJ, di Pengaturan muncul panduan pengaturan. Mencakup
  seluruh 29 halaman: Dashboard, Denah Pasar, Tempat Usaha, Pedagang,
  Tagihan, Tunggakan, seluruh menu Ketahanan Pangan, seluruh menu
  Akuntansi, seluruh menu Laporan & CALK, Persuratan, Impor, Pusat
  Sinkronisasi, Backup, Jejak Audit, Persetujuan, Pengaturan, dan
  Ganti Password.
- **Tombol "i" kecil di dalam form:** ada di samping judul form
  yang aturannya paling penting — Tambah Jurnal, Ubah Data LPJ
  (Bab III, V, XII, XIII), Catat Pembayaran Tagihan, Tambah Catatan
  CALK, Alokasi SHU di Pengaturan, Tambah Akun COA, Tambah Akun
  Kas/Bank, Tambah Aset Tetap, dan Catat Penjualan Hasil Pangan.
  Isinya aturan pengisian form itu secara spesifik.

**Catatan:** tombol "i" hanya menampilkan panduan — tidak mengubah
data apa pun.
# Perbaikan Laporan & CALK — SIM-BUMDesa V1.4.3 (lanjutan)

Paket kumulatif (mencakup v1.1, v1.2, v1.2.2, v1.3, v1.4, v1.4.1, v1.4.2).
Terapkan dengan mengekstrak isi ZIP menimpa folder aplikasi Anda, lalu
klik `instal.bat` sekali. Database Anda TIDAK ikut di ZIP dan TIDAK
berubah isinya — kecuali perbaikan otomatis saat server jalan (lihat
"Yang berubah otomatis" di bawah).

## Yang baru di v1.4.3 — Upload Struk / Kuitansi di Jurnal Umum

Setiap transaksi jurnal kini bisa dilampiri bukti berupa foto/pindai
struk atau kuitansi (JPG, PNG, WebP, atau PDF).

- **Saat isi jurnal:** di form "Tambah Jurnal Seimbang" ada seksi
  "Bukti Transaksi (Struk / Kuitansi)". Pilih file, isi keterangan
  tiap file bila perlu, lalu posting jurnal seperti biasa — bukti ikut
  tersimpan bersama jurnal yang baru dibuat.
- **Sesudah jurnal tersimpan:** buka detil jurnal, di bawah tabel
  rincian akun ada blok "Bukti Transaksi". Dari sini bukti bisa
  ditambah lagi, dilihat (pratinjau gambar, PDF terbuka di tab baru),
  atau dihapus.
- **Tanda di daftar:** jurnal yang punya bukti menampilkan lencana
  kuning "N bukti" di baris ringkasnya, jadi mudah dicari saat audit.

**Aturan:**

- Maksimal 5 bukti per jurnal, masing-masing maksimal 5 MB.
- Yang boleh mengunggah/menghapus bukti: admin, bendahara, direktur
  (sama seperti yang boleh memposting jurnal).
- Bukti tersimpan di dalam database (bukan file terpisah), sehingga
  ikut backup & restore dan tidak hilang saat pindah komputer.
- Mengunggah/menghapus bukti tercatat di Jejak Audit Sistem.

## Yang berubah otomatis di database Anda (v1.4.3)

- Tabel baru `journal_attachments` dibuat otomatis saat server
  pertama kali jalan. Jurnal lama tetap tampil seperti biasa, hanya
  tanpa bukti sampai dilampirkan.
# Perbaikan Laporan & CALK — SIM-BUMDesa V1.4.2 (lanjutan)

Paket kumulatif (mencakup v1.1, v1.2, v1.2.2, v1.3, v1.4, v1.4.1).
Terapkan dengan mengekstrak isi ZIP menimpa folder aplikasi Anda, lalu
klik `instal.bat` sekali. Database Anda TIDAK ikut di ZIP dan TIDAK
berubah isinya — kecuali perbaikan otomatis saat server jalan (lihat
bagian v1.4/v1.4.1 di bawah dan "Yang berubah otomatis" v1.4.2).

## Yang baru di v1.4.2 — Form Ubah Data di halaman LPJ

Empat bab LPJ kini bisa diubah datanya langsung dari halaman LPJ
(tombol **Ubah Data** di kepala tiap bab, untuk admin/direktur/
bendahara). Narasi tiap bab tetap bisa disunting lewat tombol
**Sunting** seperti sebelumnya.

- **Bab III — Ikhtisar Keuangan:** keempat kartu angka bisa diubah —
  Total Aset Desa, Aset Lancar, Total Pendapatan, Laba Bersih Usaha,
  dan Setoran PADes.
- **Bab V — Analisa Kinerja:** kedua kartu operasional bisa diubah —
  pasar (total unit, kios/los/lapak, terisi/kosong/renovasi, pedagang
  aktif, realisasi retribusi) dan pangan (populasi & kelahiran kambing,
  kolam bioflok, siklus tanam, penjualan panen, surplus pangan).
  Okupansi dan jumlah komoditas aktif dihitung ulang otomatis dari
  angka yang diisi.
- **Bab XII — Rencana Strategis:** judul dan isi ketiga kartu rencana
  bisa diubah bebas.
- **Bab XIII — Risiko & Mitigasi:** setiap sel tabel risiko bisa
  diubah, baris bisa ditambah atau dihapus (maksimal 10 baris).

**Aturan yang penting diketahui:**

- Perubahan hanya berlaku untuk **LPJ periode yang sedang dibuka**
  (tahunan/semesteran dan tahunnya). Periode lain tidak ikut berubah.
- Perubahan hanya mengubah **tampilan LPJ**. Jurnal, data operasional,
  dan laporan lain (Neraca, Laba Rugi, Arus Kas, CALK) tidak berubah.
  Bab VII–IX LPJ tetap memakai angka jurnal.
- Bab yang datanya diubah manual ditandai lencana **"Data diubah
  manual"** di kepala bab, dan tiap isian yang diubah diberi label
  "manual" saat form dibuka.
- Kosongkan isian (atau tombol **Kembalikan ke data sistem**) untuk
  kembali ke data sistem.
- Mengubah isi LPJ setelah disahkan membuat pengesahan berikutnya
  menjadi versi baru (hash dokumen ikut berubah). Perubahan tercatat
  di Jejak Audit Sistem.

## Yang berubah otomatis di database Anda (v1.4.2)

- Tabel baru `lpj_content_overrides` dibuat otomatis saat server
  pertama kali jalan. Bila belum pernah diubah, LPJ menampilkan data
  sistem seperti biasa.
# Perbaikan Laporan & CALK — SIM-BUMDesa V1.4.1 (lanjutan)

Paket kumulatif (mencakup v1.1, v1.2, v1.2.2, v1.3, v1.4). Terapkan dengan
mengekstrak isi ZIP menimpa folder aplikasi Anda, lalu klik `instal.bat`
sekali. Database Anda TIDAK ikut di ZIP dan TIDAK berubah isinya —
kecuali perbaikan otomatis saat server jalan (lihat bagian v1.4 di bawah
dan "Yang berubah otomatis" v1.4.1).

## Yang baru di v1.4.1 — Pengaturan persentase Alokasi SHU

Persentase pembagian Sisa Hasil Usaha (SHU) / Laba Bersih kini bisa
diatur sendiri, tidak lagi tertanam di kode.

- **Letak:** menu Admin → Pengaturan BUMDesa, seksi baru "Alokasi Sisa
  Hasil Usaha (SHU) / Laba Bersih Berjalan" di bawah seksi pengurus.
- **Isi:** lima kolom persen — PADes, Cadangan Modal, Jasa Pengurus,
  Pendidikan, Dana Sosial — dengan contoh hitung langsung (mis. dari
  laba Rp 10.000.000) dan penanda jumlah yang harus tepat 100%.
- **Nilai awal:** PADes 35%, Cadangan 20%, Pengurus 25%, Pendidikan
  10%, Sosial 10% — sama seperti v1.4, jadi tidak ada yang berubah
  bila Anda tidak menyentuh pengaturan ini.
- **Berlaku untuk:** LPJ (Bab IX memo usulan & kartu Setoran PADes)
  dan CALK-10 (nilai dan persen di tabel, plus kalimat persentase di
  narasi CALK-10 ikut diperbarui otomatis saat pengaturan disimpan).
- **Siapa yang boleh mengubah:** hanya admin dan direktur. Bendahara
  dan peran lain hanya bisa melihat.
- **Validasi:** kelima persen harus bilangan bulat 0–100 dan
  jumlahnya tepat 100%, kalau tidak penyimpanan ditolak.
- **Catatan penting:** setelah persentase diubah, laporan yang sudah
  disahkan perlu disahkan ulang, karena isi laporannya berubah
  (angka dan hash dokumen ikut berubah). Perubahan tercatat di Jejak
  Audit Sistem.

## Yang berubah otomatis di database Anda (v1.4.1)

- Tabel baru `shu_allocation_settings` dibuat otomatis saat server
  pertama kali jalan. Bila belum pernah diubah, laporan memakai
  persentase bawaan 35/20/25/10/10.
# Perbaikan Laporan & CALK — SIM-BUMDesa V1.4 (lanjutan)

Paket kumulatif (mencakup v1.1, v1.2, v1.2.2, v1.3). Terapkan dengan
mengekstrak isi ZIP menimpa folder aplikasi Anda, lalu klik `instal.bat`
sekali. Database Anda TIDAK ikut di ZIP dan TIDAK berubah isinya —
kecuali dua perbaikan otomatis saat pertama kali server v1.4 jalan
(lihat "Yang berubah otomatis di database Anda").

## Yang diperbaiki di v1.4 — Semua temuan audit menu Laporan & CALK

Audit 7 Desember 2026 menemukan angka yang tidak mengikuti periode,
angka contoh yang masih menempel di laporan, status pengesahan palsu,
dan arus kas yang tidak bisa direkonsiliasi. Semuanya diperbaiki:

### Arus Kas — ditulis ulang dengan metode langsung
- Sebelumnya: pendanaan selalu Rp 0 (padahal ada penyertaan modal
  Rp 195.000.000), pembelian kambing Rp 195.000.000 tidak masuk
  investasi, saldo awal kas selalu Rp 0, dan ketiga seksi berjumlah
  Rp 35.495.000 sementara kenaikan kas tertulis Rp 37.344.000
  (selisih Rp 1.849.000 yang tidak bisa dijelaskan).
- Sekarang: setiap jurnal yang menyentuh kas dihitung pergerakan
  kas bersihnya lalu diklasifikasikan tepat satu kali (pendapatan/
  beban/kewajiban → operasi, aset non-kas → investasi, ekuitas →
  pendanaan). Berlaku identitas: saldo awal + operasi + investasi +
  pendanaan = saldo akhir. Tahun 2026: operasi Rp 35.332.000,
  investasi -Rp 197.250.000, pendanaan Rp 199.262.000, kenaikan
  Rp 37.344.000, saldo awal Rp 0, saldo akhir Rp 37.344.000 —
  rekonsiliasi SEIMBANG dan ditampilkan sebagai lencana di halaman.
- "Penerimaan kas" sekarang kas yang benar-benar masuk, bukan saldo
  pendapatan akrual (piutang Rp 2.250.000 tidak lagi dihitung
  seolah diterima tunai).

### LPJ — angka mengikuti periode, bukan angka contoh
- Filter Tahun/Semester I/Semester II kini benar-benar memengaruhi
  angka (sebelumnya hanya judul yang berubah). LPJ Semester I 2026
  dan LPJ Tahunan 2026 menghasilkan angka berbeda.
- Bab VII rincian aset dari saldo akun periode berjalan (sebelumnya
  angka contoh: Kas Rp 94.000.000, Bank Rp 250.000.000, Bangunan
  Rp 200.000.000). Bab VIII footer TOTAL KEWAJIBAN & EKUITAS kini
  kewajiban + ekuitas = Rp 347.343.000 = total aset (sebelumnya
  hanya ekuitas, kurang Rp 15.575.000).
- Bab IX dihitung dari jurnal: saldo awal, penyertaan modal baru,
  cadangan & laba ditahan, laba periode — dan menjumlah ke saldo
  akhir ekuitas Rp 331.768.000 (sebelumnya modal awal hardcoded
  Rp 500.000.000).
- Bab X memakai arus kas metode langsung; saldo awal kas kini
  Rp 0 (sebelumnya fallback Rp 250.000.000 dari mana-mana).
- Bab V statistik dari data nyata: okupansi, unit terisi/kosong,
  ternak ("Belum ada batch ternak" bila tabel ternak kosong),
  kolam dan sawah ("Belum ada data" bila kosong). Narasi analisa
  kinerja yang masih berisi angka contoh (okupansi 81%, pemulihan
  piutang 91,2%, panen 3 hektar) diganti narasi netral yang merujuk
  ke tabel Bab V.
- Narasi tersimpan yang masih menyebut BUMDesa "Maju Bersama
  Sejahtera" / Desa Sukamaju diperbaiki otomatis menjadi nama
  organisasi/desa Anda saat LPJ pertama kali dibuka setelah upgrade.
- Alokasi SHU disatukan dengan CALK: PADes 35%, Cadangan Modal 20%,
  Jasa Pengurus 25%, Dana Pendidikan 10%, Dana Sosial 10%
  (sebelumnya LPJ memakai PADes 40% sehingga berbeda Rp 892.300
  dengan CALK). PADes 2026: Rp 6.246.100. Persentase ini mengikuti
  narasi CALK-10; bila AD/ART BUMDesa menetapkan lain, beri tahu
  kami agar angkanya diubah. Alokasi ditampilkan sebagai USULAN
  (memo) dan belum dibukukan sebagai jurnal.

### Neraca — tanggal, catatan CALK, dan peringatan utang negatif
- Berlabel "Per 31 Desember 2026" sesuai akhir tahun yang dipilih,
  dengan pilihan tahun (sebelumnya tanggal hardcoded 31 Oktober
  2026 padahal 56 jurnal setelah tanggal itu ikut terhitung).
- Kolom Catatan berisi kode CALK tiap akun (CALK-03 s.d. CALK-07).
- Tombol Sahkan tampil untuk bendahara (sebelumnya hanya admin/
  direktur di layar, padahal backend mengizinkan bendahara).
- Dua akun kewajiban bersaldo negatif kini diberi peringatan di
  halaman (lihat "Yang masih perlu tindakan bendahara" di bawah).

### Laba Rugi — beban umum tidak lagi hilang
- Seksi Beban Umum & Administrasi Rp 29.377.000 kini ditampilkan
  (sebelumnya beban terlihat hanya Rp 44.957.000 sementara JUMLAH
  BEBAN Rp 74.334.000). Pendapatan Lain-lain juga ditampilkan bila
  ada. Tabel perbandingan kinerja antar unit kini terisi (sebelumnya
  endpoint-nya tidak pernah dipanggil).

### CALK — dokumen sendiri, bukan bayangan Neraca
- CALK kini punya baris laporan sendiri berstatus awal DRAFT
  (sebelumnya memakai baris Neraca dan langsung berstatus APPROVED
  tanpa ada yang mengesahkan). Versi dan tombol Sahkan-nya sendiri.
- Catatan CALK terhubung ke baris CALK (sebelumnya menunjuk baris
  Neraca versi lama). Tombol Tambah Catatan kini berfungsi.
- Kolom "Periode Sebelumnya" dihitung dari tahun sebelumnya
  (sebelumnya selalu Rp 0). Baris contoh aset tetap hardcoded
  dihapus — bila tidak ada aset tetap, tabel dibiarkan kosong.

### Lintas laporan
- Ekspor CSV di Neraca, Laba Rugi, Arus Kas, dan CALK (LPJ tetap
  cetak saja karena dokumen naratif).
- Status/versi/tanggal dari data asli, bukan hardcoded. Lencana
  integritas memakai sidik jari SHA-256 isi laporan (sebelumnya
  angka jam yang berubah setiap render).
- Pengesahan idempotent: mengesahkan ulang data yang sama tidak
  membuat versi baru. Penandatangan diambil dari record organisasi,
  bukan nama akun yang mengklik Sahkan.
- Parameter tanggal kini divalidasi dan diikat sebagai parameter
  SQL (sebelumnya bisa disisipi perintah SQL lewat parameter).
- Bila laporan gagal dimuat, halaman menampilkan pesan error —
  bukan dokumen berisi Rp 0.
- Sidebar tidak lagi menulis "Desa Sukamaju"; nama desa diambil
  dari data organisasi Anda. Judul LPJ tidak lagi tertimpa nomor
  dokumen di kop.
- Data contoh instal baru: nama desa/kecamatan/kabupaten contoh
  disimpan tanpa awalan ("Sukamaju", bukan "Desa Sukamaju") agar
  instal baru tidak menampilkan "Desa Desa Sukamaju" di sidebar
  dan kop laporan.

## Yang berubah otomatis di database Anda (sekali jalan, saat server v1.4 pertama jalan)
1. Kolom `document_hash` ditambahkan ke tabel `financial_reports`
   (sidik jari isi laporan untuk idempotensi pengesahan).
2. Baris laporan CALK dibuat (status DRAFT) dan semua catatan CALK
   dihubungkan ulang ke baris itu.
3. Narasi LPJ tersimpan yang masih berisi "Maju Bersama Sejahtera" /
   "Sukamaju" dan angka contoh analisa kinerja diperbaiki dan disimpan
   kembali. Narasi yang sudah Anda edit sendiri tidak diubah.

## Yang masih perlu tindakan bendahara (bukan bug kode)
Dua akun kewajiban bersaldo negatif — pembayaran bagi hasil tercatat
melebihi kewajibannya, jadi perlu ditelusuri dan dibuat jurnal koreksi:
- `2.1.01.04 Utang Bagi Hasil / Alokasi Beban Operasional`: -Rp 100.000
  (debit Rp 6.924.000 vs kredit Rp 6.824.000)
- `2.1.01.06 Hutang Bagi Hasil ke Pemerintah Desa`: -Rp 63.000
  (debit Rp 11.691.000 vs kredit Rp 11.628.000)
Halaman Neraca v1.4 menampilkan peringatan untuk kedua akun ini.

## Bukti verifikasi v1.4 (server uji, data Tahun Buku 2026)
- TypeScript backend & frontend bersih, build frontend lolos.
- 73 pemeriksaan API lolos: rekonsiliasi arus kas, LPJ tahunan vs
  Semester I, Bab VII–X LPJ, SHU LPJ = CALK (PADes Rp 6.246.100),
  Neraca seimbang Rp 347.343.000, CALK draft + catatan terhubung,
  periode sebelumnya (dibuktikan dengan jurnal uji 2025 lalu dihapus),
  sahkan dua kali tidak menambah versi, sahkan oleh bendahara
  berhasil, injeksi SQL pada parameter tanggal ditolak (400),
  tambah catatan CALK berhasil.
- Angka arus kas dikonfirmasi ulang dengan query SQL independen.
- Screenshot 5 halaman diperiksa: tidak ada judul bertumpuk, angka
  hilang, atau status palsu. Cetak LPJ 11 halaman A4 dan Arus Kas
  2 halaman A4 rapi (tidak ada sel meluber).
- Uji instal baru dan uji upgrade atas v1.3 lolos (lihat bawah).

## Uji instal baru & upgrade (dilakukan di komputer uji)
- Instal baru: ekstrak bersih paket v1.4, `npm install` backend +
  frontend, build, server jalan, login direktur berhasil, halaman
  laporan tersaji.
- Upgrade: paket v1.4 ditimpa di atas instalasi v1.3 beserta database
  dan `backend/.env` lama; setelah `instal.bat`, data lama utuh
  (total aset Rp 347.343.000, laba Rp 17.846.000 tidak berubah),
  narasi LPJ lama terperbaiki, catatan CALK terhubung ulang ke baris
  CALK, dan kolom `document_hash` terbentuk otomatis.

## Cara upgrade dari v1.3
1. Backup dulu lewat menu Backup Data (atau salin folder `data/`).
2. Ekstrak ZIP v1.4 menimpa folder aplikasi lama. JANGAN hapus
   folder `data/` dan file `backend/.env`.
3. Klik `instal.bat` sekali, tunggu sampai server jalan, lalu login
   seperti biasa (`direktur / bumdesa123` bila password belum diubah).
4. Buka menu Laporan & CALK dan periksa: Neraca berlabel
   "Per 31 Desember 2026", Arus Kas menampilkan lencana
   "REKONSILIASI SEIMBANG", dan CALK berstatus DRAFT.

# Perbaikan Keamanan, Cetak & Login — SIM-BUMDesa V1.2

Paket ini berisi kode sumber SIM-BUMDesa yang sudah diperbaiki dari hasil
evaluasi 7 Desember 2026 (v1.1) ditambah perbaikan halaman login (v1.2).
Terapkan dengan mengekstrak isi ZIP menimpa salinan repo Anda (file yang
tidak ada di ZIP tidak berubah), lalu ikuti langkah instalasi di bawah.
Database Anda TIDAK ikut di ZIP dan TIDAK berubah isinya — kecuali
password yang otomatis di-hash saat pertama kali server jalan (lihat
poin 2).

## Yang diperbaiki di v1.3 — Hasil cetak tabel rapi seperti naskah resmi

### Masalah yang terlihat di hasil cetak v1.1/v1.2
Hasil cetak Buku Besar (dan laporan lain) belum rapi seperti contoh
naskah resmi: tabel hanya punya garis pemisah baris yang sangat tipis
tanpa garis vertikal dan tanpa bingkai luar sehingga terlihat seperti
daftar biasa; kolom URAIAN terlalu sempit sehingga deskripsi terlipat
3-4 baris; baris "Total Mutasi" ikut tercetak di setiap potongan
halaman padahal akun masih berlanjut; dan buku besar setahun
membengkak menjadi 69 halaman.

### Perbaikannya
- Grid tabel formal saat cetak (berlaku untuk SEMUA halaman laporan:
  buku besar, neraca saldo, neraca, laba rugi, arus kas, LPJ, CALK,
  kas, surat, tagihan): bingkai luar tebal, semua sel bergaris,
  kepala tabel berlatar abu-abu dan diulang di setiap halaman.
- Lebar kolom buku besar dikunci (Tanggal 11%, No. Jurnal 17%,
  Uraian 34%, Debit 12,5%, Kredit 12,5%, Saldo 14%) supaya deskripsi
  muat satu baris dan angka tidak terpotong.
- Baris "Total Mutasi" hanya tercetak di akhir akun yang sebenarnya
  (tidak lagi berulang di tengah akun).
- Kartu akun boleh mengalir ke halaman berikut (tidak lagi
  meninggalkan ruang kosong besar); kepala kartu dijaga tetap
  menempel dengan tabelnya.
- Kop surat dirapikan saat cetak: judul dan nomor badan hukum muat
  satu baris seperti naskah referensi.
- Angka di dalam sel tabel dicetak tanpa awalan "Rp" (kolom sudah
  berlabel "(RP)" dan ringkasan di atas tabel tetap memakai "Rp").
  Ini yang membuat angka muat satu baris di kertas A4 portrait
  dengan huruf yang tetap terbaca.
- Margin halaman cetak: sisi 12 mm (dari 15 mm).

### Bukti verifikasi (Chromium headless, data seed, Tahun Buku 2026)
- Buku Besar setahun: 69 halaman menjadi **42 halaman**, 0 sel tabel
  yang meluber, "Total Mutasi" muncul tepat 31 kali (satu per akun),
  tanda tangan penutup tercetak di halaman terakhir.
- Neraca Saldo: 4 halaman, 0 sel meluber, total Debit = Kredit
  Rp 423.751.000 (100% seimbang).
- Tampilan layar ikut membaik karena lebar kolom yang sama dipakai
  di layar (deskripsi satu baris, lencana DIBALIK/PEMBALIK turun ke
  bawah nomor jurnal bila tidak muat).

## Yang diperbaiki di v1.2.2 — Server crash: `Cannot find module 'bcryptjs'`
 — Server crash: `Cannot find module 'bcryptjs'`

### Penyebabnya (akhirnya ketahuan dari screenshot jendela server)
Server TIDAK PERNAH JALAN. Saat `start-server.bat` dijalankan, server
langsung crash dengan:

```
Error: Cannot find module 'bcryptjs'
```

`bcryptjs` adalah dependensi BARU sejak v1.1. Bila `npm install` tidak
dijalankan ulang di folder backend setelah mengekstrak ZIP, paket itu
tidak ada dan server mati sebelum sempat melayani apa pun — termasuk
login. Halaman login yang terlihat di browser berasal dari proses
lama/salinan lain, sementara permintaan loginnya tidak pernah sampai
ke server yang benar. Inilah sebabnya login selalu gagal meski
password di database sudah benar.

### Perbaikannya
- `instal.bat` (baru): installer sekali jalan — memeriksa Node.js,
  `npm install` backend + frontend, build frontend, dan membuat
  `backend\.env` dengan `JWT_SECRET` acak bila belum ada. Setelah
  selesai, server langsung dijalankan.
- `start-server.bat` (diperbaiki): sebelum menjalankan server, otomatis
  memeriksa apakah `bcryptjs` terpasang (bila belum, `npm install`
  dijalankan dulu) dan apakah `backend\.env` ada (bila belum, dibuat
  dari template dengan secret acak). Jadi kesalahan ini tidak akan
  terulang diam-diam.

### Cara memperbaiki instalasi Anda (cukup sekali)
1. Ekstrak paket v1.2.2 ini menimpa folder aplikasi.
2. Klik dua kali **`instal.bat`** dan tunggu sampai server jalan.
   (Butuh koneksi internet untuk `npm install` pertama kali.)
3. Login dengan `direktur / bumdesa123`.

Alternatif manual bila tidak mau memakai `instal.bat`:
```
cd backend
npm install
cd ..
```
lalu jalankan `start-server.bat` seperti biasa.

## Yang diperbaiki di v1.2.1 — Tidak bisa login (alat reset password)

### Penyebabnya
Di kode LAMA, login dengan password `bumdesa123` selalu diterima untuk
akun mana pun — apa pun isi password yang tersimpan di database. Jadi
"login berhasil" dulu BUKAN bukti bahwa password tersimpan di database
adalah `bumdesa123`. Di kode baru (v1.1, sudah benar), password yang
diketik dicocokkan dengan yang tersimpan: bila password tersimpan di
database Anda ternyata BUKAN `bumdesa123` (pernah diubah, atau berasal
dari seed versi lain), login dengan `bumdesa123` PASTI gagal dengan
pesan "Username atau password tidak sesuai".

### Perbaikannya
- `backend/scripts/cek-akun.cjs` + `cek-akun.bat` (baru): menampilkan
  daftar akun beserta status passwordnya (hash bcrypt / plaintext
  `bumdesa123` / plaintext LAIN / kosong / nonaktif) TANPA menampilkan
  isi password. Hanya membaca, tidak mengubah apa pun.
- `backend/scripts/reset-password.cjs` + `reset-password.bat` (baru):
  mereset password satu akun menjadi hash bcrypt dan mengaktifkan
  kembali akunnya. Pemakaian:
  `reset-password.bat admin bumdesa123`
  (password baru minimal 8 karakter, tanpa spasi).

### Cara memperbaiki login Anda
1. Klik dua kali `cek-akun.bat` — lihat status password tiap akun.
2. Bila tertulis "plaintext LAIN" atau "KOSONG", jalankan
   `reset-password.bat <username> bumdesa123`, lalu login lagi.
   Contoh: `reset-password.bat admin bumdesa123`
3. Setelah bisa masuk, segera ganti password lewat menu Ganti Password.

### Terverifikasi
Kondisi ini direproduksi di VPS: password admin diubah menjadi
plaintext lain, login `admin / bumdesa123` gagal 401 persis seperti
laporan pengguna; setelah `reset-password.cjs admin bumdesa123`,
login berhasil. Reset ke password lain juga terverifikasi (password
lama ditolak 401, password baru diterima).

## Yang diperbaiki di v1.2 — Halaman login

### Kenapa halaman login "tidak ada"
Halaman login sebenarnya sudah ada di kode (`/login`), tetapi TIDAK
PERNAH MUNCUL karena dua hal:
1. Tidak ada penjaga route: membuka aplikasi langsung masuk ke
   Dashboard tanpa login.
2. `AuthContext` diam-diam login otomatis sebagai `direktur` tanpa
   password setiap kali sesi gagal dimuat — kembaran frontend dari
   celah auth backend yang diperbaiki di v1.1.

### Perbaikannya
- `frontend/src/components/auth/RequireAuth.tsx` (baru): semua halaman
  di dalam Layout kini wajib login. Belum login → diarahkan ke
  `/login`. Sudah login lalu membuka `/login` → diarahkan ke Dashboard.
- `frontend/src/context/AuthContext.tsx`: auto-login sebagai direktur
  DIHAPUS. Sesi tidak valid berarti belum login.
- `frontend/src/pages/Login.tsx` (ditulis ulang):
  - Username dan password SELALU kosong saat dibuka (sebelumnya password
    demo `bumdesa123` sudah terisi).
  - Tombol peran kini HANYA mengisi username lalu fokus ke kolom
    password — tidak ada lagi login sekali klik dengan password demo.
  - Tombol tampil/sembunyikan password, pesan error yang jelas bila
    username/password salah, dan status loading saat memproses.
- `frontend/src/App.tsx`: route `/` dibungkus `RequireAuth`.

### Terverifikasi di browser sungguhan (Chromium headless)
- Buka `/` tanpa login → dialihkan ke `/login`, kolom kosong.
- Password salah → pesan error tampil, tetap di `/login`.
- Login `direktur / bumdesa123` → masuk Dashboard.
- Refresh saat login → tetap di Dashboard.
- Token dihapus lalu buka `/` → kembali ke `/login`.

## Yang diperbaiki di v1.1 (tetap ada di paket ini)

### 1. API tidak lagi bisa diakses tanpa login
- `backend/src/middleware/auth.middleware.ts`: fallback yang otomatis
  memakai user admin pertama bila tidak ada token SUDAH DIHAPUS.
  Tanpa token valid, semua endpoint kini 401.
- Celah terkait yang ikut ditutup: login tanpa password. Sebelumnya
  `switchPersona` (menu ganti peran di header) login hanya dengan
  username. Kini password wajib diisi, KECUALI bila
  `DEMO_PERSONA_SWITCH=true` di `.env` — dan itu hanya untuk uji lokal
  di komputer sendiri, jangan pernah true di server yang bisa diakses
  pihak lain.

### 2. JWT secret wajib dari environment, tanpa nilai default
- Secret lama (`bumdesa-sejahtera-secret-key-2026`) sudah bocor di repo
  publik dan tidak bisa dipakai lagi: server MENOLAK jalan bila
  `JWT_SECRET` kosong, kurang dari 32 karakter, atau masih memakai
  nilai lama itu.
- Semua token lama otomatis tidak berlaku setelah secret diganti
  (semua pengguna harus login ulang — itu memang tujuannya).

### 3. Password disimpan sebagai hash bcrypt
- `backend/src/db/seed.ts`: password demo baru di-hash dengan bcrypt.
- Saat server pertama kali jalan setelah perbaikan ini, password
  plaintext lama di database Anda otomatis diubah menjadi hash bcrypt
  (log: "Migrasi keamanan: N password plaintext diubah menjadi hash
  bcrypt"). Passwordnya sendiri tidak berubah — `bumdesa123` tetap
  berlaku, kini dalam bentuk hash.
- Endpoint baru `POST /api/auth/change-password` (login dulu) +
  halaman "Ganti Password" (menu sidebar Operasional & Tata Kelola,
  dan menu pengguna di header). Ganti password demo segera setelah
  instalasi — `bumdesa123` diketahui publik karena tertulis di README.

### 4. CORS dibatasi
- `backend/src/server.ts`: tidak lagi `origin: '*'`. Hanya origin di
  `CORS_ORIGINS` (default `http://localhost:5000,http://localhost:5173`)
  yang diizinkan.

### 5. Cetak: scrollbar tidak lagi ikut tercetak
- `frontend/src/index.css`: blok `@media print` baru untuk SEMUA
  halaman cetak (neraca, laba rugi, arus kas, CALK, LPJ, buku besar,
  neraca saldo, kas, surat, tagihan).
- Penyebabnya: layout memakai `<main class="overflow-y-auto">`
  setinggi viewport di dalam wrapper `overflow-hidden`; saat print,
  browser mencetak scrollbar dan memotong isi di luar layar.
  Perbaikannya: saat print, semua kontainer gulir dibuka
  (`overflow: visible`, tinggi otomatis), scrollbar disembunyikan,
  overlay (toast/modal/banner) tidak dicetak, dan mode gelap dipaksa
  ke mode terang agar kertas tidak hitam.
- Satu koreksi tambahan: aturan lama `table { break-inside: avoid }`
  membuat tabel panjang (mis. Buku Besar) tersendat paginasinya;
  kini hanya tiap baris yang dijaga utuh, tabel boleh lanjut halaman.

### Tambahan dalam paket
- `backend/.env.example`: template konfigurasi (JWT_SECRET,
  CORS_ORIGINS, DEMO_PERSONA_SWITCH).
- `.gitignore`: `node_modules/`, `dist/`, `.env`, dan database tidak
  lagi ikut ter-commit (repo lama 349 MB karena semua itu ikut masuk).

## Cara instalasi (Windows)

```bat
REM 1. Ekstrak ZIP ini menimpa folder repo SIM-BUMDesa Anda.
REM    Jangan timpa folder data\ (database Anda tetap dipakai).

REM 2. Buat file konfigurasi & isi secret acak:
copy backend\.env.example backend\.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
REM    Tempel hasil perintah di atas sebagai JWT_SECRET di backend\.env

REM 3. Install dependensi (bcryptjs baru ikut ter-install):
cd backend && npm install
cd ..\frontend && npm install

REM 4. Build:
cd ..\backend && npm run build
cd ..\frontend && npm run build

REM 5. Jalankan seperti biasa:
cd ..\backend && npm run dev:backend
REM    Buka http://localhost:5000 — login direktur / bumdesa123

REM 6. Ganti password demo lewat menu Ganti Password (sidebar).
```

## Yang terverifikasi di VPS sebelum paket ini dibuat

- Tanpa token: `GET /api/market/units`, `/api/audit/`, `/api/auth/me`,
  `/api/accounting/coa` → 401 (sebelumnya 200).
- Login tanpa password → 401. Login `direktur / bumdesa123` → 200.
- Token palsu yang ditandatangani dengan secret lama → 401.
- CORS: Origin `https://evil.example` tidak mendapat header
  `Access-Control-Allow-Origin`; `http://localhost:5173` mendapatkannya.
- Ganti password: berhasil; password lama ditolak (401), password baru
  diterima; lalu dikembalikan ke `bumdesa123` untuk demo.
- RBAC tetap jalan (petugas_pasar buat jurnal → 403).
- 6 password di database termigrasi ke hash bcrypt (`$2b$10$...`).
- Jurnal seimbang tetap terposting dan bisa dibalik (regresi lolos).
- Build backend (tsc) dan frontend (tsc + Vite) lolos; CSS cetak baru
  ada di hasil build; halaman Ganti Password ada di bundle.
- Server menolak jalan tanpa `.env` (pesan SECURITY yang jelas).

## Yang belum terverifikasi

- Hasil cetak visual di printer/browser: tidak ada headless browser di
  VPS pengujian, jadi perbaikan cetak diverifikasi dari sisi kode dan
  hasil build, bukan dari lembar cetak sungguhan. Coba cetak satu
  laporan (mis. Neraca) dan periksa: tidak ada scrollbar, semua baris
  tercetak, dan tidak ada halaman kosong. Bila masih ada yang aneh,
  kirim screenshot hasil cetaknya.
- `GET /api/auth/personas` masih publik (daftar nama pengguna untuk
  layar login). Tidak ada password di sana, tapi bila ingin, endpoint
  itu bisa diproteksi setelah layar login diubah.

## File yang diubah

v1.3 (tabel cetak rapi):
- `frontend/src/index.css` — blok cetak §4: grid tabel, thead/tfoot,
  kartu akun, kop, margin halaman
- `frontend/src/pages/accounting/GeneralLedgerPage.tsx` — colgroup,
  angka tanpa "Rp" di sel tabel, lencana jurnal bisa melipat,
  baris Saldo Awal satu baris
- `frontend/src/utils/formatters.ts` — sudah ada `formatNumber`,
  dipakai untuk sel angka tabel

v1.2.2 (installer anti-crash):
- `instal.bat` — baru
- `start-server.bat` — cek otomatis bcryptjs + .env sebelum jalan

v1.2.1 (alat reset password):
- `backend/scripts/cek-akun.cjs` + `cek-akun.bat` — baru
- `backend/scripts/reset-password.cjs` + `reset-password.bat` — baru

v1.2 (login):
- `frontend/src/components/auth/RequireAuth.tsx` — baru
- `frontend/src/context/AuthContext.tsx` — hapus auto-login direktur
- `frontend/src/pages/Login.tsx` — ditulis ulang
- `frontend/src/App.tsx` — route `/` dibungkus RequireAuth

v1.1 (keamanan & cetak):
- `backend/src/middleware/auth.middleware.ts` — hapus fallback, JWT_SECRET wajib
- `backend/src/server.ts` — dotenv dimuat pertama, CORS allowlist
- `backend/src/db/seed.ts` — hash bcrypt + migrasi password plaintext
- `backend/src/modules/auth/auth.routes.ts` — login bcrypt, password wajib, change-password
- `backend/package.json`, `backend/package-lock.json` — tambah bcryptjs
- `backend/.env.example` — baru
- `.gitignore` — baru
- `frontend/src/index.css` — blok @media print baru
- `frontend/src/components/layout/OfflineBanner.tsx` — banner tidak ikut tercetak
- `frontend/src/pages/ChangePasswordPage.tsx` — baru
- `frontend/src/components/layout/Sidebar.tsx`,
  `frontend/src/components/layout/Header.tsx` — rute & menu Ganti Password

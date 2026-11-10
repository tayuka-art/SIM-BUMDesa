"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_TEMPLATES = void 0;
const express_1 = require("express");
const uuid_1 = require("uuid");
const database_1 = require("../../db/database");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const audit_middleware_1 = require("../../middleware/audit.middleware");
const router = (0, express_1.Router)();
// Default templates generator
exports.DEFAULT_TEMPLATES = [
    {
        template_code: 'TPL-SEWA-RUKO-PASAR',
        category: 'perjanjian_sewa',
        title: 'Surat Perjanjian Sewa Ruko Pasar (12 Pasal & Lampiran BAST)',
        description: 'Format baku resmi perjanjian sewa ruko pasar desa 12 pasal (Pasal 1 s/d 12), hak & kewajiban, wanprestasi, saksi-saksi, dan Lampiran Berita Acara Serah Terima (BAST)',
        body_template: `SURAT PERJANJIAN SEWA RUKO
{nama_pasar_kapital}
Nomor: {nomor_surat}

Pada hari ini, {hari_surat}, tanggal {tanggal_surat} bulan {bulan_surat} tahun Dua Ribu Dua Puluh Enam (2026), bertempat di {nama_pasar}, {desa}, {kecamatan}, {kabupaten}, telah dibuat dan disepakati Perjanjian Sewa Ruko {nama_pasar}, oleh dan antara:

PIHAK PERTAMA
{nama_bumdes}, selaku pengelola {nama_pasar}, berkedudukan di {desa}, {kecamatan}, {kabupaten}, dalam hal ini diwakili oleh:
Nama        : {nama_pihak_pertama}
Jabatan     : {jabatan_pihak_pertama}
NIK         : {nik_pihak_pertama}
Alamat      : {alamat_pihak_pertama}
Selanjutnya disebut PIHAK PERTAMA.

PIHAK KEDUA
Nama                  : {nama_pihak_kedua}
NIK                   : {nik_pihak_kedua}
Tempat/Tanggal Lahir  : {ttl_pihak_kedua}
Alamat                : {alamat_pihak_kedua}
Nomor HP/WA           : {telepon_pihak_kedua}
Jenis Usaha           : {jenis_usaha}
Selanjutnya disebut PIHAK KEDUA.

PIHAK PERTAMA dan PIHAK KEDUA selanjutnya secara bersama-sama disebut PARA PIHAK.

PARA PIHAK sepakat untuk mengadakan Perjanjian Sewa Ruko {nama_pasar} dengan ketentuan sebagai berikut:

PASAL 1
OBJEK SEWA
1. PIHAK PERTAMA menyewakan kepada PIHAK KEDUA 1 (satu) unit ruko yang berada di {nama_pasar} yang dikelola oleh {nama_bumdes}.
2. Identitas ruko yang disewakan adalah:
   - Nomor/Blok Ruko : {kode_unit}
   - Luas            : {luas_m2} m²
   - Lokasi          : {nama_pasar}
   - Desa            : {desa}
   - Kecamatan       : {kecamatan}
   - Kabupaten       : {kabupaten}
3. Ruko tersebut digunakan untuk kegiatan usaha: {jenis_usaha}.
4. PIHAK KEDUA tidak diperkenankan menggunakan ruko untuk kegiatan yang bertentangan dengan peraturan perundang-undangan, ketertiban umum, norma agama, maupun ketentuan pengelolaan {nama_pasar}.

PASAL 2
JANGKA WAKTU SEWA
1. Perjanjian sewa berlaku selama {durasi_sewa}, terhitung sejak tanggal {tanggal_mulai} sampai dengan tanggal {tanggal_selesai}.
2. Perpanjangan masa sewa dapat dilakukan berdasarkan kesepakatan PARA PIHAK.
3. Permohonan perpanjangan sewa disampaikan oleh PIHAK KEDUA kepada PIHAK PERTAMA paling lambat 30 (tiga puluh) hari sebelum masa sewa berakhir.
4. Perpanjangan sewa dituangkan dalam perjanjian atau dokumen administrasi baru sesuai ketentuan {nama_bumdes}.

PASAL 3
HARGA DAN PEMBAYARAN SEWA
1. Harga sewa ruko yang disepakati PARA PIHAK adalah sebesar:
   Rp {nilai_sewa} ({terbilang_sewa})
   untuk masa sewa sebagaimana dimaksud dalam Pasal 2.
2. Pembayaran sewa dilakukan oleh PIHAK KEDUA kepada PIHAK PERTAMA dengan cara:
   Tunai / Transfer ke rekening resmi BUMDesa, selambat-lambatnya tanggal {jatuh_tempo_bayar}.
3. Setiap pembayaran sewa wajib dibuktikan dengan kuitansi/tanda bukti pembayaran resmi yang diterbitkan oleh {nama_bumdes}.
4. Apabila terdapat biaya lain yang menjadi kewajiban PIHAK KEDUA, seperti listrik, air, kebersihan, keamanan, atau biaya operasional lainnya, maka pembayarannya dilakukan sesuai ketentuan pengelolaan {nama_pasar}.

PASAL 4
HAK DAN KEWAJIBAN PIHAK PERTAMA
PIHAK PERTAMA mempunyai hak dan kewajiban:
1. Menyerahkan ruko kepada PIHAK KEDUA dalam kondisi yang layak untuk digunakan sesuai peruntukannya.
2. Menerima pembayaran sewa sesuai dengan nilai dan waktu yang telah disepakati.
3. Melakukan pengawasan terhadap penggunaan ruko dan ketertiban lingkungan {nama_pasar}.
4. Memberikan teguran apabila PIHAK KEDUA melanggar ketentuan dalam perjanjian ini.
5. Berhak mengakhiri perjanjian apabila PIHAK KEDUA melakukan pelanggaran berat terhadap ketentuan perjanjian.
6. Menjaga dan mengelola fasilitas umum {nama_pasar} sesuai kewenangan dan ketentuan yang berlaku.

PASAL 5
HAK DAN KEWAJIBAN PIHAK KEDUA
PIHAK KEDUA mempunyai hak dan kewajiban:
1. Menggunakan ruko selama masa sewa sesuai dengan peruntukan yang telah disepakati.
2. Membayar sewa tepat waktu sesuai ketentuan Pasal 3.
3. Menjaga kebersihan, keamanan, ketertiban, dan kondisi ruko.
4. Membayar biaya listrik, air, kebersihan, keamanan, atau biaya lain yang menjadi kewajibannya.
5. Tidak menyewakan kembali atau mengalihkan penggunaan ruko kepada pihak lain tanpa persetujuan tertulis dari PIHAK PERTAMA.
6. Tidak melakukan perubahan bentuk, struktur, atau konstruksi ruko tanpa persetujuan PIHAK PERTAMA.
7. Tidak menggunakan ruko untuk menyimpan atau menjual barang yang dilarang oleh peraturan perundang-undangan.
8. Bertanggung jawab atas kerusakan ruko yang timbul akibat kelalaian atau kesengajaan PIHAK KEDUA.
9. Mengembalikan ruko kepada PIHAK PERTAMA setelah masa sewa berakhir dalam keadaan baik dan bersih, dengan memperhatikan kondisi wajar akibat pemakaian.

PASAL 6
PEMELIHARAAN DAN KERUSAKAN
1. Pemeliharaan ringan akibat penggunaan sehari-hari menjadi tanggung jawab PIHAK KEDUA.
2. Kerusakan yang timbul karena kelalaian atau kesalahan PIHAK KEDUA menjadi tanggung jawab PIHAK KEDUA.
3. Kerusakan yang disebabkan oleh faktor di luar kendali PARA PIHAK akan dibicarakan dan diselesaikan berdasarkan kesepakatan.
4. Setiap perubahan atau renovasi ruko harus mendapatkan persetujuan PIHAK PERTAMA terlebih dahulu.

PASAL 7
LARANGAN
PIHAK KEDUA dilarang:
1. Mengalihkan atau menyewakan kembali ruko kepada pihak lain tanpa persetujuan tertulis PIHAK PERTAMA.
2. Mengubah fungsi ruko tanpa persetujuan PIHAK PERTAMA.
3. Membongkar, memindahkan, atau mengubah bagian bangunan ruko secara permanen tanpa izin.
4. Menggunakan ruko untuk kegiatan ilegal atau kegiatan yang dapat mengganggu ketertiban {nama_pasar}.
5. Menyimpan bahan/barang berbahaya yang dapat membahayakan keselamatan orang lain atau bangunan pasar.
6. Melakukan kegiatan yang menimbulkan gangguan terhadap pedagang atau pengguna pasar lainnya.

PASAL 8
WANPRESTASI DAN SANKSI
1. PIHAK KEDUA dinyatakan melakukan wanprestasi apabila tidak memenuhi kewajiban sebagaimana diatur dalam perjanjian ini.
2. Apabila PIHAK KEDUA terlambat membayar sewa, PIHAK PERTAMA berhak memberikan teguran secara lisan dan/atau tertulis.
3. Apabila setelah diberikan teguran PIHAK KEDUA tetap tidak memenuhi kewajibannya, PIHAK PERTAMA dapat melakukan tindakan sesuai ketentuan pengelolaan {nama_pasar} dan kesepakatan PARA PIHAK.
4. Dalam hal terjadi pelanggaran berat, PIHAK PERTAMA dapat mengakhiri perjanjian secara sepihak setelah memberikan pemberitahuan kepada PIHAK KEDUA.
5. Penyelesaian kewajiban pembayaran dan/atau kerugian akibat pelanggaran tetap menjadi tanggung jawab PIHAK KEDUA.

PASAL 9
BERAKHIRNYA PERJANJIAN
Perjanjian ini berakhir apabila:
1. Jangka waktu sewa sebagaimana tercantum dalam Pasal 2 telah berakhir.
2. PARA PIHAK sepakat mengakhiri perjanjian sebelum masa sewa berakhir.
3. PIHAK KEDUA melakukan pelanggaran terhadap ketentuan perjanjian.
4. Ruko tidak dapat digunakan karena keadaan kahar (force majeure) atau sebab lain yang ditetapkan sesuai ketentuan yang berlaku.
5. Terdapat ketentuan pemerintah atau kebijakan pengelolaan {nama_pasar} yang menyebabkan perjanjian tidak dapat dilanjutkan.

PASAL 10
KEADAAN KAHAR (FORCE MAJEURE)
1. Yang dimaksud keadaan kahar adalah keadaan di luar kemampuan PARA PIHAK, antara lain bencana alam, kebakaran, kerusuhan, kebijakan pemerintah, atau keadaan lain yang secara langsung menyebabkan ruko tidak dapat digunakan.
2. Apabila terjadi keadaan kahar, PARA PIHAK akan melakukan musyawarah untuk menentukan penyelesaian yang adil dan disepakati bersama.

PASAL 11
PENYELESAIAN PERSELISIHAN
1. Setiap perselisihan yang timbul akibat pelaksanaan perjanjian ini akan diselesaikan terlebih dahulu melalui musyawarah untuk mufakat.
2. Apabila musyawarah tidak mencapai kesepakatan, PARA PIHAK dapat menempuh penyelesaian sesuai ketentuan hukum yang berlaku.

PASAL 12
KETENTUAN PENUTUP
1. Hal-hal yang belum diatur dalam perjanjian ini akan diatur kemudian berdasarkan kesepakatan PARA PIHAK dan dituangkan dalam addendum apabila diperlukan.
2. Perjanjian ini dibuat dalam 2 (dua) rangkap, masing-masing bermeterai sesuai ketentuan yang berlaku dan mempunyai kekuatan hukum yang sama.
3. Perjanjian ini mulai berlaku sejak tanggal ditandatangani oleh PARA PIHAK.
4. Dengan ditandatanganinya perjanjian ini, PARA PIHAK menyatakan telah membaca, memahami, dan menyetujui seluruh ketentuan yang tercantum di dalamnya tanpa adanya paksaan dari pihak mana pun.

Demikian Surat Perjanjian Sewa Ruko {nama_pasar} ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.

Dibuat di : {desa}
Tanggal   : {tanggal_surat} {bulan_surat} {tahun_surat}

PIHAK PERTAMA                                PIHAK KEDUA
{nama_bumdes}                                PENYEWA RUKO
Pengelola {nama_pasar}
Direktur,


( {nama_pihak_pertama} )                     ( {nama_pihak_kedua} )

SAKSI-SAKSI:
Saksi I                                      Saksi II
(Perangkat Desa / Pengelola)                 (Perwakilan Pedagang)


( ........................................ )  ( ........................................ )

================================================================================
LAMPIRAN: BERITA ACARA SERAH TERIMA RUKO
================================================================================
Pada hari ini, {hari_surat} tanggal {tanggal_surat} {bulan_surat} {tahun_surat}, PIHAK PERTAMA telah menyerahkan dan PIHAK KEDUA telah menerima 1 (satu) unit ruko {nama_pasar} dengan rincian:

- Nomor/Blok Ruko  : {kode_unit}
- Kondisi Bangunan : Layak, Baik, dan Bersih
- Instalasi Listrik: Terpasang Aktif & Meteran Mandiri
- Instalasi Air    : Tersedia dan Berfungsi Baik
- Kunci            : 2 (dua) buah (kunci rolling door dan gembok)
- Fasilitas lain   : Rolling door, ventilasi, instalasi lampu, stopkontak

Dengan demikian, sejak tanggal tersebut ruko menjadi tanggung jawab PIHAK KEDUA selama masa sewa sesuai dengan Surat Perjanjian Sewa Ruko {nama_pasar}.

PIHAK PERTAMA                                PIHAK KEDUA
{nama_bumdes}                                Penyewa


( {nama_pihak_pertama} )                     ( {nama_pihak_kedua} )`,
        terms_template: JSON.stringify([
            'Pembayaran sewa tepat waktu melalui kuitansi resmi BUMDesa',
            'Tidak menyewakan kembali (sub-lease) kepada pihak lain tanpa izin tertulis Direktur BUMDesa',
            'Tidak mengubah struktur fisik permanen ruko tanpa persetujuan tertulis pengelola',
            'Wajib menjaga kebersihan, keselamatan kelistrikan, dan mematuhi jam operasional pasar',
            'Berita Acara Serah Terima (BAST) fisik ruko menjadi bagian mengikat dari perjanjian ini'
        ])
    },
    {
        template_code: 'TPL-PKS-TERNAK-KAMBING',
        category: 'kemitraan',
        title: 'Surat Perjanjian Kerja Sama Investasi & Pengelolaan Ternak Kambing (24 Pasal & 3 Lampiran)',
        description: 'Format baku resmi PKS ketahanan pangan budidaya ternak kambing: 24 pasal, bagi hasil 50:50, mitigasi kematian/wabah/bencana, dan 3 Lampiran lengkap (RAB, Proyeksi, & BAST Bagi Hasil)',
        body_template: `PERJANJIAN KERJA SAMA
INVESTASI DAN PENGELOLAAN PETERNAKAN KAMBING
PROGRAM KETAHANAN PANGAN
{nama_bumdes_kapital} {desa_kapital}
DENGAN
{nama_mitra_kapital}
Nomor: {nomor_surat}

PERJANJIAN KERJA SAMA
INVESTASI DAN PENGELOLAAN PETERNAKAN KAMBING

Pada hari ini, {hari_surat}, tanggal {tanggal_surat} bulan {bulan_surat} tahun Dua Ribu Dua Puluh Enam (2026), bertempat di {desa}, telah dibuat dan disepakati Perjanjian Kerja Sama antara:

1. PIHAK PERTAMA
   {nama_bumdes} {desa}, diwakili oleh:
   Nama        : {nama_pihak_pertama}
   Jabatan     : {jabatan_pihak_pertama}
   Alamat      : {alamat_pihak_pertama}
   Selanjutnya disebut sebagai PIHAK PERTAMA.

2. PIHAK KEDUA
   {nama_mitra}, diwakili oleh:
   Nama            : {nama_pihak_kedua}
   Jabatan/Status  : {jabatan_pihak_kedua}
   Alamat          : {alamat_pihak_kedua}
   Selanjutnya disebut sebagai PIHAK KEDUA.

PIHAK PERTAMA dan PIHAK KEDUA selanjutnya secara bersama-sama disebut PARA PIHAK.

PASAL 1
MAKSUD DAN TUJUAN
Perjanjian ini menjadi dasar kerja sama investasi dan pengelolaan usaha peternakan kambing dalam rangka mendukung Program Ketahanan Pangan {desa} melalui {nama_bumdes}.

PASAL 2
RUANG LINGKUP
Kerja sama meliputi penyediaan modal, pengadaan dan pemeliharaan kambing, pakan, kesehatan, pengawasan, pencatatan, pemasaran/penjualan, perhitungan keuntungan bersih, dan pembagian keuntungan.

PASAL 3
NILAI INVESTASI
1. Dana PIHAK PERTAMA sebesar Rp {nilai_investasi_total}.
2. Direncanakan untuk {jumlah_kambing} ekor kambing.
3. Nilai investasi per ekor Rp {investasi_per_ekor}.
4. Total nilai investasi {jumlah_kambing} ekor Rp {total_investasi_ternak} dan sisa dana Rp {sisa_dana_administrasi} dicatat dalam administrasi usaha.

PASAL 4
JANGKA WAKTU
1. Kerja sama berlaku {durasi_bulan} bulan sejak serah terima ternak/modal.
2. Perpanjangan dilakukan berdasarkan kesepakatan tertulis.

PASAL 5
KOMPONEN BIAYA
Investasi per ekor Rp {investasi_per_ekor} terdiri dari: bibit Rp {biaya_bibit}; pakan Rp {biaya_pakan_per_bulan} × 6 bulan = Rp {biaya_pakan_total}; tenaga perawatan Rp {biaya_perawatan}/6 bulan; obat-obatan dan vitamin Rp {biaya_obat_vitamin}/6 bulan.

PASAL 6
KEWAJIBAN PIHAK PERTAMA
Menyediakan dana, melakukan monitoring, menerima laporan, melakukan verifikasi wajar, dan menerima bagian keuntungan sesuai perjanjian.

PASAL 7
KEWAJIBAN PIHAK KEDUA
Mengelola ternak secara profesional; menjamin pakan, air, kebersihan dan kesehatan; mencatat kondisi ternak; segera melaporkan kejadian penting; tidak menjual/mengalihkan/menjaminkan ternak tanpa persetujuan; melakukan penjualan secara transparan; dan menyampaikan laporan usaha.

PASAL 8
KEPEMILIKAN DAN PENGELOLAAN
Dana investasi dan ternak yang dibeli dari dana tersebut merupakan aset/investasi usaha sesuai perjanjian. PIHAK KEDUA bertindak sebagai pengelola/operator.

PASAL 9
KEUNTUNGAN BERSIH
Keuntungan Bersih = Total Hasil Penjualan – Modal/Biaya Usaha yang Diakui. Biaya harus berkaitan langsung dengan usaha dan dapat dipertanggungjawabkan. Target Rp {target_untung_per_ekor}/ekor adalah proyeksi, bukan jaminan.

PASAL 10
PEMBAGIAN KEUNTUNGAN
1. Keuntungan bersih terealisasi dibagi 50% untuk PIHAK PERTAMA dan 50% untuk PIHAK KEDUA.
2. Proyeksi: investasi Rp {total_investasi_ternak}; keuntungan Rp {proyeksi_keuntungan}; hasil penjualan Rp {proyeksi_penjualan}; bagian masing-masing Rp {bagian_bumdes}.
3. Pembagian akhir menggunakan realisasi.

PASAL 11
KEMATIAN KARENA KELALAIAN
Apabila kambing mati akibat kelalaian PIHAK KEDUA, termasuk kekurangan/kesalahan pakan, kurang perawatan, keterlambatan penanganan penyakit, kandang tidak layak, atau kurang pengawasan, kerugian menjadi tanggung jawab PIHAK KEDUA. Setiap kematian wajib dilaporkan dan didokumentasikan.

PASAL 12
KEMATIAN MASSAL, WABAH, DAN BENCANA
Jika terjadi kematian massal akibat wabah penyakit atau bencana yang tidak disebabkan kelalaian PIHAK KEDUA, risiko ditanggung 50% PIHAK PERTAMA dan 50% PIHAK KEDUA, kecuali disepakati lain secara tertulis. Penyebab sedapat mungkin didukung keterangan tenaga kesehatan hewan/dokter hewan/instansi berwenang atau pihak independen yang disepakati.

PASAL 13
KEHILANGAN/PENCURIAN
Kehilangan akibat kelalaian PIHAK KEDUA menjadi tanggung jawab PIHAK KEDUA. Jika terbukti pencurian dan tidak ada kelalaian, PARA PIHAK mengevaluasi berdasarkan bukti dan laporan pihak berwenang.

PASAL 14
PENJUALAN TERNAK
Penjualan dilakukan setelah masa pemeliharaan atau waktu lain yang disepakati. Harga dan transaksi dicatat serta dapat diverifikasi. Target hasil penjualan/profit merupakan proyeksi. Hasil penjualan menjadi dasar perhitungan keuntungan bersih.

PASAL 15
PELAPORAN DAN TRANSPARANSI
PIHAK KEDUA menyampaikan laporan jumlah ternak, kesehatan, kematian, biaya, perkembangan, penjualan, penerimaan dan keuntungan. PIHAK PERTAMA berhak melakukan verifikasi.

PASAL 16
MONITORING
PIHAK PERTAMA dapat melakukan monitoring berkala dengan pemberitahuan wajar dan PIHAK KEDUA memberikan akses wajar terhadap ternak, kandang dan dokumen terkait.

PASAL 17
LARANGAN
Dilarang tanpa persetujuan tertulis PIHAK PERTAMA: menjual/memindahtangankan di luar mekanisme, menggunakan dana untuk kepentingan pribadi, menjaminkan ternak, menyembunyikan kematian/kehilangan/penjualan, atau melakukan tindakan yang merugikan usaha.

PASAL 18
FORCE MAJEURE
Keadaan kahar meliputi bencana alam, wabah yang tidak disebabkan kelalaian, kebakaran, atau kejadian lain di luar kemampuan wajar PARA PIHAK. Pihak terdampak wajib segera memberi tahu dan melakukan mitigasi.

PASAL 19
PENGAKHIRAN
Kerja sama berakhir karena jangka waktu selesai, tujuan selesai, kesepakatan PARA PIHAK, atau kondisi lain yang diatur. Penyelesaian aset, hasil penjualan, biaya dan keuntungan dilakukan melalui perhitungan bersama.

PASAL 20
WANPRESTASI
Pihak yang dirugikan dapat memberikan teguran tertulis dan meminta perbaikan. Jika tidak diperbaiki, penyelesaian dilakukan sesuai perjanjian dan ketentuan yang berlaku.

PASAL 21
PERSELISIHAN
Perselisihan diselesaikan melalui musyawarah, kemudian mediasi, dan bila tetap tidak selesai dapat ditempuh mekanisme hukum yang berlaku.

PASAL 22
PERUBAHAN
Perubahan perjanjian hanya sah apabila dibuat tertulis dan ditandatangani PARA PIHAK dalam addendum atau dokumen perubahan.

PASAL 23
DOKUMEN PENDUKUNG
Dokumen pendukung meliputi Berita Acara Serah Terima Modal/Ternak, Register Ternak, RAB, laporan perkembangan/kesehatan, rekap penjualan, dan Berita Acara Perhitungan serta Pembagian Keuntungan.

PASAL 24
PENUTUP
Perjanjian dibuat 2 (dua) rangkap asli yang mempunyai kekuatan sama, dibaca, dipahami dan disepakati PARA PIHAK tanpa paksaan.

Dibuat di  : {desa}
Pada tanggal: {tanggal_surat} {bulan_surat} {tahun_surat}

TANDA TANGAN PARA PIHAK

PIHAK PERTAMA                                PIHAK KEDUA
{nama_bumdes} {desa}                         {nama_mitra}
Direktur,                                     Pengelola/Mitra Peternakan,


( {nama_pihak_pertama} )                     ( {nama_pihak_kedua} )

SAKSI-SAKSI:
Saksi 1 (Pemerintah Desa)                    Saksi 2 (Perwakilan Kelompok Tani)


( ........................................ )  ( ........................................ )

================================================================================
LAMPIRAN I – RINCIAN INVESTASI {jumlah_kambing} EKOR KAMBING
================================================================================
+-------------------------------+--------------------+-------------------------+
| Komponen Biaya                | Per Ekor           | {jumlah_kambing} Ekor   |
+-------------------------------+--------------------+-------------------------+
| Bibit kambing                 | Rp {biaya_bibit}   | Rp 110.000.000          |
| Pakan (6 bulan)               | Rp {biaya_pakan_total} | Rp 59.400.000       |
| Tenaga perawatan              | Rp {biaya_perawatan}   | Rp 19.800.000       |
| Obat & vitamin                | Rp {biaya_obat_vitamin}| Rp 5.720.000        |
+-------------------------------+--------------------+-------------------------+
| TOTAL NILAI INVESTASI         | Rp {investasi_per_ekor}| Rp {total_investasi_ternak}|
| Sisa dana kas usaha           | —                  | Rp {sisa_dana_administrasi} |
+-------------------------------+--------------------+-------------------------+

================================================================================
LAMPIRAN II – PROYEKSI HASIL DAN PEMBAGIAN KEUNTUNGAN
================================================================================
+------------------------------------------+-----------------------------------+
| Uraian                                   | Nilai Proyeksi                    |
+------------------------------------------+-----------------------------------+
| Jumlah kambing dipelihara                | {jumlah_kambing} ekor             |
| Total investasi awal                     | Rp {total_investasi_ternak}       |
| Target keuntungan per ekor               | Rp {target_untung_per_ekor}       |
| Proyeksi total keuntungan                | Rp {proyeksi_keuntungan}          |
| Proyeksi total penerimaan hasil jual     | Rp {proyeksi_penjualan}           |
| Bagian BUMDesa (50%)                     | Rp {bagian_bumdes}                |
| Bagian {nama_mitra} (50%)                | Rp {bagian_mitra}                 |
+------------------------------------------+-----------------------------------+
Catatan: Angka proyeksi merupakan estimasi bisnis rasional, bukan jaminan hasil mutlak. Pembagian akhir secara sah menggunakan realisasi penjualan riil dikurangi biaya yang dapat dipertanggungjawabkan.

================================================================================
LAMPIRAN III – BERITA ACARA PERHITUNGAN DAN PEMBAGIAN KEUNTUNGAN (BAST REALISASI)
================================================================================
Pada hari ini, ...................., bertempat di {desa}, telah dilakukan perhitungan realisasi hasil usaha peternakan kambing program ketahanan pangan:

+------------------------------------------+-----------------------------------+
| Uraian Hasil Usaha                       | Realisasi Pembukuan               |
+------------------------------------------+-----------------------------------+
| Total penerimaan hasil penjualan riil    | Rp ______________________________ |
| Total biaya / modal diakui               | Rp ______________________________ |
| Keuntungan bersih terealisasi            | Rp ______________________________ |
| Bagian BUMDesa (50%)                     | Rp ______________________________ |
| Bagian {nama_mitra} (50%)                | Rp ______________________________ |
+------------------------------------------+-----------------------------------+

Tempat/Tanggal Penyelesaian: {desa}, ____________________

PIHAK PERTAMA                                PIHAK KEDUA
{nama_bumdes} {desa}                         {nama_mitra}


( {nama_pihak_pertama} )                     ( {nama_pihak_kedua} )`,
        terms_template: JSON.stringify([
            'Investasi program ketahanan pangan peternakan kambing sistem bagi hasil 50% BUMDesa dan 50% Aufa Farm',
            'Biaya investasi per ekor Rp1.772.000 mencakup bibit, pakan 6 bulan, tenaga perawatan, dan obat/vitamin',
            'Kematian akibat kelalaian ditanggung penuh mitra pengelola; kematian massal/wabah/bencana non-kelalaian ditanggung 50:50',
            'Pelaporan kesehatan berkala dan monitoring berkala oleh tim pengawas BUMDesa',
            'Pencatatan realisasi penjualan transparan dituangkan dalam Berita Acara Perhitungan dan Pembagian Keuntungan'
        ])
    },
    {
        template_code: 'TPL-SEWA-KIOS',
        category: 'perjanjian_sewa',
        title: 'Surat Perjanjian Sewa Menyewa Tempat Usaha Kios/Los Pasar Desa',
        description: 'Format baku perjanjian sewa tempat usaha pasar desa antara BUMDesa dan pedagang penyewa (8 Pasal komprehensif)',
        body_template: `SURAT PERJANJIAN SEWA MENYEWA TEMPAT USAHA PASAR DESA SUKAMAJU
Nomor: {nomor_surat}

Pada hari ini, {hari_tanggal}, bertempat di Kantor BUMDesa "Maju Bersama Sejahtera" Desa Sukamaju, yang bertanda tangan di bawah ini:

1. Nama: {nama_pihak_pertama}
   Jabatan: {jabatan_pihak_pertama}
   Alamat: {alamat_pihak_pertama}
   Bertindak untuk dan atas nama Badan Usaha Milik Desa (BUMDesa) "Maju Bersama Sejahtera" Desa Sukamaju, selanjutnya disebut sebagai PIHAK PERTAMA.

2. Nama: {nama_pihak_kedua}
   NIK: {nik_pihak_kedua}
   No. Telepon: {telepon_pihak_kedua}
   Alamat: {alamat_pihak_kedua}
   Bertindak untuk dan atas nama diri sendiri selaku penyewa tempat usaha, selanjutnya disebut sebagai PIHAK KEDUA.

Kedua belah pihak sepakat mengikatkan diri dalam Perjanjian Sewa Menyewa Tempat Usaha Pasar Desa dengan syarat dan ketentuan sebagai berikut:

PASAL 1: OBJEK PERJANJIAN
PIHAK PERTAMA menyewakan kepada PIHAK KEDUA, dan PIHAK KEDUA menyewa dari PIHAK PERTAMA berupa Tempat Usaha berupa {jenis_unit} dengan Kode Unit: {kode_unit}, berukuran luas {luas_m2} m2, yang berlokasi di {nama_zona}, Pasar Desa Sukamaju.

PASAL 2: JANGKA WAKTU SEWA
1. Sewa menyewa ini berlaku untuk jangka waktu {durasi_sewa}, terhitung mulai tanggal {tanggal_mulai} sampai dengan tanggal {tanggal_selesai}.
2. Perpanjangan masa sewa wajib diajukan oleh PIHAK KEDUA secara tertulis kepada PIHAK PERTAMA paling lambat 30 (tiga puluh) hari sebelum masa sewa berakhir.

PASAL 3: TARIF DAN CARA PEMBAYARAN
1. Tarif sewa yang disepakati adalah sebesar Rp {nilai_sewa} ({terbilang_sewa}) per periode {siklus_sewa}.
2. Pembayaran sewa dilakukan paling lambat tanggal 10 pada setiap awal periode pembayaran melalui Kasir Pasar Desa Sukamaju atau rekening resmi BUMDesa Bank BPD Jateng.
3. Keterlambatan pembayaran dikenakan sanksi denda administratif dan/atau surat peringatan sesuai Tata Tertib Pasar.

PASAL 4: HAK DAN KEWAJIBAN PIHAK PERTAMA
1. PIHAK PERTAMA berhak menerima pembayaran uang sewa dan retribusi tepat waktu.
2. PIHAK PERTAMA berhak melakukan penertiban, pemeliharaan fisik area umum, serta pengawasan atas kepatuhan tata tertib pasar.
3. PIHAK PERTAMA berkewajiban menjamin ketenangan, penerangan lorong umum, dan ketersediaan sistem pembuangan sampah pasar.

PASAL 5: HAK DAN KEWAJIBAN PIHAK KEDUA
1. PIHAK KEDUA berhak menggunakan tempat usaha yang disewa untuk aktivitas dagang {jenis_dagangan} yang sah dan tidak melanggar hukum.
2. PIHAK KEDUA berkewajiban memelihara kebersihan kios/los, menjaga instalasi listrik mandiri sesuai standar keselamatan PLN, dan membayar retribusi kebersihan harian.
3. PIHAK KEDUA wajib mematuhi jam operasional pasar yang ditetapkan oleh Pengelola Pasar Desa (04.00 - 17.00 WIB).

PASAL 6: LARANGAN BAGI PIHAK KEDUA
1. PIHAK KEDUA dilarang keras menyewakan kembali (sub-lease), memindahtangankan hak sewa, atau mengalihkan tempat usaha kepada pihak lain tanpa persetujuan tertulis resmi dari Direktur BUMDesa.
2. PIHAK KEDUA dilarang melakukan perombakan struktur dinding/tiang permanen kios tanpa izin teknis pengelola.
3. PIHAK KEDUA dilarang memperdagangkan barang terlarang, narkotika, zat berbahaya, senjata tajam tanpa izin, atau barang curian.

PASAL 7: SANKSI DAN PEMUTUSAN PERJANJIAN
1. Apabila PIHAK KEDUA menunggak pembayaran sewa selama 3 (tiga) bulan berturut-turut setelah diberikan Surat Peringatan (SP) I, II, dan III, maka PIHAK PERTAMA berhak mencabut hak sewa dan menyegel tempat usaha.
2. Uang sewa yang telah disetorkan tidak dapat ditarik kembali apabila pemutusan perjanjian diakibatkan oleh pelanggaran PIHAK KEDUA.

PASAL 8: PENYELESAIAN PERSELISIHAN
Segala perselisihan yang timbul akan diselesaikan secara musyawarah untuk mufakat dengan mediasi Pemerintah Desa Sukamaju. Apabila tidak tercapai mufakat, para pihak sepakat menyelesaikannya melalui Pengadilan Negeri Banyumas.

Demikian Surat Perjanjian ini dibuat dalam rangkap 2 (dua) bermaterai cukup dan memiliki kekuatan hukum yang sama.`,
        terms_template: JSON.stringify([
            'Wajib menjaga kebersihan dan menampung sampah di kantong terpilah',
            'Tidak diperkenankan menambah kanopi atau display dagangan melewati garis batas lorong',
            'Wajib menyediakan alat pemadam api ringan (APAR) mini untuk kios kuliner/kompor',
            'Pembayaran retribusi wajib melalui bukti karcis resmi bernomor seri BUMDesa'
        ])
    },
    {
        template_code: 'TPL-TATIB-PEDAGANG',
        category: 'aturan_pedagang',
        title: 'Surat Keputusan Tata Tertib & Aturan Pedagang Pasar Desa Sukamaju',
        description: 'Aturan baku ketertiban pasar, tata cara zonasi, jam operasional, dan sanksi pelanggaran pedagang',
        body_template: `TATA TERTIB DAN PERATURAN RESMI PEDAGANG PASAR DESA SUKAMAJU
PENGELOLA: BUMDesa "MAJU BERSAMA SEJAHTERA"

BAB I: KETENTUAN UMUM
1. Setiap pedagang yang beraktivitas di Pasar Desa Sukamaju wajib terdaftar dalam Sistem Manajemen Pasar BUMDesa dan memiliki Nomor Izin Usaha Pasar (NIUP).
2. Zonasi dagang terbagi menjadi 4 zona: Zona A (Kuliner & Sembako), Zona B (Pakaian & Klontong), Zona C (Daging & Ikan), dan Zona D (Lapak Sayur/Buah).

BAB II: JAM OPERASIONAL & LOGISTIK
1. Jam buka pasar umum ditetapkan pukul 04.00 WIB s/d 17.00 WIB setiap hari.
2. Bongkar muat barang dagangan (loading dock) hanya diizinkan pada pukul 02.00 - 05.30 WIB dan pukul 17.00 - 19.00 WIB agar tidak mengganggu arus lalu lintas pengunjung.

BAB III: RETRIBUSI & KEBERSIHAN
1. Setiap pedagang los/lapak harian wajib membayar retribusi harian karcis sebesar Rp 5.000,- yang ditarik oleh petugas berseragam resmi.
2. Iuran pengelolaan sampah bulanan sebesar Rp 30.000,- per tempat usaha untuk pembiayaan pengangkutan sampah ke TPA kabupaten.
3. Pedagang dilarang membuang air limbah daging/ikan langsung ke lorong pengunjung dan wajib menggunakan bak cuci serta drainase keramik tertutup.

BAB IV: KESELAMATAN & KETERTIBAN
1. Instalasi kabel listrik dilarang menumpuk (stopkontak cabang ganda berlebihan) guna mencegah risiko korsleting listrik.
2. Dilarang merokok di zona pakaian dan penyimpanan sembako kering.
3. Menjaga kerukunan antarpedagang, dilarang melakukan intimidasi atau memonopoli lorong umum.

BAB V: TAHAPAN SANKSI PELANGGARAN
Pelanggaran terhadap tata tertib ini dikenakan sanksi berjenjang:
1. Peringatan Lisan oleh Koordinator Lapangan Pasar (Maksimal 2 kali teguran)
2. Surat Peringatan Pertama (SP-1) dengan masa pembinaan 7 hari kerja
3. Surat Peringatan Kedua (SP-2) disertai denda administratif Rp 50.000,-
4. Surat Peringatan Ketiga (SP-3) dan pembekuan izin tempat usaha selama 14 hari
5. Pembatalan Perjanjian Sewa dan pengosongan paksa tempat usaha oleh tim penertiban pasar desa.`,
        terms_template: JSON.stringify([
            'Jam operasional: 04.00 - 17.00 WIB',
            'Retribusi karcis harian Rp 5.000,- wajib berstempel resmi',
            'Iuran sampah bulanan Rp 30.000,-',
            'Dilarang memperluas meja melebihi tanda batas garis kuning 20 cm'
        ])
    },
    {
        template_code: 'TPL-JUAL-BELI-PANGAN',
        category: 'perjanjian_jual_beli',
        title: 'Surat Perjanjian Jual Beli Komoditas & Hasil Produksi Ketahanan Pangan',
        description: 'Format kontrak jual beli hasil peternakan (kambing), perikanan (lele/nila), atau pertanian (beras organik)',
        body_template: `SURAT PERJANJIAN JUAL BELI HASIL KETAHANAN PANGAN DESA
Nomor: {nomor_surat}

Pada hari ini, {hari_tanggal}, dibuat dan disepakati perjanjian jual beli komoditas pangan antara:

PIHAK PERTAMA (PENJUAL):
Nama: {nama_pihak_pertama}
Jabatan: Manajer Unit Ketahanan Pangan BUMDesa "Maju Bersama Sejahtera"
Alamat: Kompleks Balai Desa Sukamaju, Kec. Karangmulya

PIHAK KEDUA (PEMBELI):
Nama: {nama_pihak_kedua}
NIK / No. Usaha: {nik_pihak_kedua}
No. Telepon: {telepon_pihak_kedua}
Alamat: {alamat_pihak_kedua}

Kedua pihak menyepakati transaksi jual beli dengan ketentuan sebagai berikut:

1. Objek Transaksi:
   - Komoditas: {rincian_komoditas}
   - Jumlah / Kuantitas: {kuantitas_barang}
   - Spesifikasi / Mutu: {spesifikasi_mutu}

2. Harga & Nilai Transaksi:
   - Harga Satuan: Rp {harga_satuan}
   - Total Nilai Transaksi: Rp {nilai_total} ({terbilang_total})

3. Cara Penyerahan & Pembayaran:
   - Lokasi Serah Terima: {lokasi_penyerahan}
   - Pembayaran dilakukan secara {metode_pembayaran} (Tunai saat timbang / Transfer rekening BUMDesa).

4. Ketentuan Jaminan Kualitas:
   PIHAK PERTAMA menjamin hewan ternak / ikan / hasil panen dalam kondisi sehat, segar, dan sesuai bobot timbangan resmi saat penyerahan.

Demikian perjanjian ini ditandatangani dengan sukarela oleh kedua pihak.`,
        terms_template: JSON.stringify([
            'Penimbangan disaksikan langsung oleh kedua belah pihak di lokasi kandang/kolam',
            'Hewan ternak bebas dari Penyakit Mulut dan Kuku (PMK) serta bersertifikat sehat',
            'Pembayaran lunas wajib dilakukan sebelum pengangkutan barang'
        ])
    },
    {
        template_code: 'TPL-KEMITRAAN-TERNAK',
        category: 'kemitraan',
        title: 'Surat Perjanjian Kemitraan Bagi Hasil Ketahanan Pangan (Ternak/Tani)',
        description: 'Perjanjian kerjasama kemitraan kelompok ternak kambing atau tani padi organik sesuai Kepmendesa 82/2022',
        body_template: `SURAT PERJANJIAN KEMITRAAN USAHA KETAHANAN PANGAN SISTEM BAGI HASIL
Nomor: {nomor_surat}

Sesuai Keputusan Menteri Desa PDTT No. 82 Tahun 2022 tentang Pedoman Ketahanan Pangan di Desa, dibuat perjanjian kemitraan antara:

PIHAK PERTAMA: Direktur BUMDesa "Maju Bersama Sejahtera" Desa Sukamaju
PIHAK KEDUA: Ketua Kelompok Tani / Ternak "{nama_pihak_kedua}" Desa Sukamaju

PASAL 1: BENTUK KEMITRAAN
Kemitraan usaha bersama dalam bidang {bidang_kemitraan} menggunakan fasilitas kandang/lahan terpadu milik desa dengan populasi {jumlah_populasi}.

PASAL 2: PENYERTAAN MODAL DAN SARANA
1. PIHAK PERTAMA menyediakan bibit indukan unggul, pakan konsentrat, fasilitas kandang, serta obat-obatan/vaksinasi.
2. PIHAK KEDUA menyediakan tenaga kerja harian pemeliharaan, pencarian pakan hijau segar (hijauan), sanitasi kandang, dan pengawasan kesehatan hewan.

PASAL 3: BAGI HASIL USAHA
1. Dari hasil penjualan panen / anakan cempe setelah dikurangi biaya pakan tambahan, keuntungan bersih dibagi:
   - BUMDesa "Maju Bersama Sejahtera": {persen_bumdes}%
   - Kelompok Peternak Mitra: {persen_mitra}%
2. Pembagian bagi hasil dilakukan secara transparan maksimal 3 (tiga) hari kerja setelah transaksi penjualan lunas.`,
        terms_template: JSON.stringify([
            'Bagi hasil 50% BUMDesa : 50% Kelompok Mitra setelah potong biaya pakan',
            'Pencatatan mutasi ternak (kelahiran & kematian) wajib dilaporkan maksimal 24 jam',
            'Seluruh penjualan wajib tercatat dalam Buku Penjualan Resmi BUMDesa'
        ])
    },
    {
        template_code: 'TPL-SP1-TUNGGAKAN',
        category: 'surat_peringatan',
        title: 'Surat Peringatan (SP-1) Keterlambatan Pembayaran Sewa Kios/Los',
        description: 'Surat peringatan resmi pertama bagi pedagang dengan tunggakan sewa atau retribusi pasar',
        body_template: `SURAT PERINGATAN PERTAMA (SP-1)
Nomor: {nomor_surat}
Lampiran: 1 (satu) berkas rincian tagihan
Perihal: Teguran Keterlambatan Pembayaran Sewa Tempat Usaha Pasar Desa

Kepada Yth.
Bpk/Ibu: {nama_pihak_kedua}
Penyewa Unit: {kode_unit} ({jenis_unit})
Pasar Desa Sukamaju, Kab. Banyumas

Dengan hormat,
Berdasarkan catatan pembukuan Unit Pengelola Pasar Desa BUMDesa "Maju Bersama Sejahtera", sampai dengan tanggal surat ini diterbitkan, Saudara tercatat memiliki kewajiban sewa dan retribusi yang belum diselesaikan sebagai berikut:

- Unit Usaha: {kode_unit} ({nama_zona})
- Periode Tunggakan: {periode_tunggakan}
- Total Tunggakan: Rp {nilai_tunggakan} ({terbilang_tunggakan})

Sehubungan dengan hal tersebut, kami meminta Saudara untuk segera melakukan klarifikasi dan pelunasan di Kantor Pengelola Pasar Desa Sukamaju paling lambat 7 (tujuh) hari kerja terhitung sejak tanggal surat ini diterima.

Apabila sampai dengan batas waktu di atas kewajiban tersebut belum diselesaikan, maka manajemen akan menerbitkan Surat Peringatan Kedua (SP-2) sesuai ketentuan Pasal 7 Perjanjian Sewa Menyewa.

Demikian surat peringatan ini disampaikan untuk menjadi perhatian dan diselesaikan dengan itikad baik.`,
        terms_template: JSON.stringify([
            'Batas pelunasan: 7 hari kerja sejak surat diterima',
            'Pelunasan dapat dicicil dengan membuat Berita Acara Kesanggupan Bayar',
            'Hubungi bendahara pasar desa untuk konfirmasi pembayaran'
        ])
    },
    {
        template_code: 'TPL-BAST-TEMPAT',
        category: 'bast',
        title: 'Berita Acara Serah Terima (BAST) Tempat Usaha Kios/Ruko/Los',
        description: 'Bukti fisik serah terima kunci, fasilitas instalasi listrik, dan kondisi fisik tempat usaha',
        body_template: `BERITA ACARA SERAH TERIMA (BAST) KUNCI & TEMPAT USAHA PASAR
Nomor: {nomor_surat}

Pada hari ini, {hari_tanggal}, kami yang bertanda tangan di bawah ini:
1. PIHAK PERTAMA (Yang Menyerahkan): Koordinator Lapangan Pasar Desa Sukamaju
2. PIHAK KEDUA (Yang Menerima): {nama_pihak_kedua} (Pedagang Penyewa)

Menyatakan telah melakukan serah terima tempat usaha dengan rincian:
- Kode Unit: {kode_unit}
- Jenis Tempat Usaha: {jenis_unit} ({luas_m2} m2)
- Lokasi: {nama_zona}, Pasar Desa Sukamaju
- Fasilitas: Rolling door berfungsi baik (2 anak kunci), instalasi listrik PLN MCB 450W, lantai plester keramik bersih, saluran air terhubung.

Sejak ditandatanganinya Berita Acara ini, PIHAK KEDUA bertanggung jawab penuh atas pemeliharaan dan pengamanan fisik tempat usaha tersebut.`,
        terms_template: JSON.stringify([
            'Kondisi rolling door dan 2 buah kunci asli diterima dalam keadaan baik',
            'Daya listrik terpasang sesuai batas ampere perjanjian',
            'Penyewa wajib melaporkan kerusakan fisik dalam 2x24 jam'
        ])
    }
];
// Helper to seed/update templates automatically
function ensureTemplatesExist() {
    for (const t of exports.DEFAULT_TEMPLATES) {
        const existing = database_1.query.get('SELECT id FROM letter_templates WHERE template_code = ?', [t.template_code]);
        if (existing) {
            database_1.query.run(`
        UPDATE letter_templates 
        SET category = ?, title = ?, description = ?, body_template = ?, terms_template = ?
        WHERE template_code = ?
      `, [t.category, t.title, t.description, t.body_template, t.terms_template, t.template_code]);
        }
        else {
            database_1.query.run(`
        INSERT INTO letter_templates (id, template_code, category, title, description, body_template, terms_template)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [(0, uuid_1.v4)(), t.template_code, t.category, t.title, t.description, t.body_template, t.terms_template]);
        }
    }
}
// 1. Get Statistics
router.get('/stats', auth_middleware_1.authMiddleware, (req, res) => {
    ensureTemplatesExist();
    const totalDocs = database_1.query.get('SELECT COUNT(*) as c FROM legal_documents')?.c || 0;
    const countSewa = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE document_type = 'perjanjian_sewa'")?.c || 0;
    const countAturan = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE document_type = 'aturan_pedagang'")?.c || 0;
    const countJualBeli = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE document_type = 'perjanjian_jual_beli'")?.c || 0;
    const countKemitraan = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE document_type = 'kemitraan'")?.c || 0;
    const countPeringatan = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE document_type = 'surat_peringatan'")?.c || 0;
    const countBAST = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE document_type = 'bast'")?.c || 0;
    const signedCount = database_1.query.get("SELECT COUNT(*) as c FROM legal_documents WHERE status = 'ditandatangani'")?.c || 0;
    res.json({
        totalDocs,
        countSewa,
        countAturan,
        countJualBeli,
        countKemitraan,
        countPeringatan,
        countBAST,
        signedCount
    });
});
// 2. Get Available Templates
router.get('/templates', auth_middleware_1.authMiddleware, (req, res) => {
    ensureTemplatesExist();
    const templates = database_1.query.all('SELECT * FROM letter_templates ORDER BY category ASC, title ASC');
    res.json({ templates });
});
// 3. List Documents
router.get('/', auth_middleware_1.authMiddleware, (req, res) => {
    ensureTemplatesExist();
    const { category, document_type, status, search } = req.query;
    let sql = `
    SELECT ld.*, u.full_name as createdByName, bu.name as businessUnitName,
           org.name as orgName, org.legal_identity_number as orgLegalNumber,
           org.village_name as orgVillage, org.district_name as orgDistrict,
           org.regency_name as orgRegency, org.province_name as orgProvince,
           org.address as orgAddress, org.phone as orgPhone, org.email as orgEmail,
           org.logo_bumdes_url as orgLogoBumdes, org.logo_desa_url as orgLogoDesa,
           org.director_name as orgDirectorName, org.director_title as orgDirectorTitle,
           org.director_nik as orgDirectorNik, org.director_sk as orgDirectorSk,
           org.secretary_name as orgSecretaryName, org.treasurer_name as orgTreasurerName
    FROM legal_documents ld
    LEFT JOIN organizations org ON org.id = ld.organization_id
    LEFT JOIN users u ON u.id = ld.created_by
    LEFT JOIN business_units bu ON bu.id = ld.business_unit_id
    WHERE 1=1
  `;
    const params = [];
    const typeFilter = category || document_type;
    if (typeFilter && typeFilter !== 'semua') {
        sql += ' AND ld.document_type = ?';
        params.push(typeFilter);
    }
    if (status && status !== 'semua') {
        sql += ' AND ld.status = ?';
        params.push(status);
    }
    if (search) {
        sql += ' AND (ld.document_number LIKE ? OR ld.title LIKE ? OR ld.second_party_name LIKE ? OR ld.related_unit_code LIKE ?)';
        const q = `%${search}%`;
        params.push(q, q, q, q);
    }
    sql += ' ORDER BY ld.created_at DESC, ld.effective_date DESC';
    const documents = database_1.query.all(sql, params);
    res.json({ documents });
});
// 4. Get Single Document with Organization Kop Surat
router.get('/:id', auth_middleware_1.authMiddleware, (req, res) => {
    const { id } = req.params;
    const doc = database_1.query.get(`
    SELECT ld.*, u.full_name as createdByName, bu.name as businessUnitName,
           org.name as orgName, org.legal_identity_number as orgLegalNumber,
           org.village_name as orgVillage, org.district_name as orgDistrict,
           org.regency_name as orgRegency, org.province_name as orgProvince,
           org.address as orgAddress, org.phone as orgPhone, org.email as orgEmail,
           org.logo_bumdes_url as orgLogoBumdes, org.logo_desa_url as orgLogoDesa,
           org.director_name as orgDirectorName, org.director_title as orgDirectorTitle,
           org.director_nik as orgDirectorNik, org.director_sk as orgDirectorSk,
           org.secretary_name as orgSecretaryName, org.treasurer_name as orgTreasurerName
    FROM legal_documents ld
    LEFT JOIN organizations org ON org.id = ld.organization_id
    LEFT JOIN users u ON u.id = ld.created_by
    LEFT JOIN business_units bu ON bu.id = ld.business_unit_id
    WHERE ld.id = ?
  `, [id]);
    if (!doc) {
        return res.status(404).json({ error: 'Dokumen surat / perjanjian tidak ditemukan' });
    }
    res.json({ document: doc });
});
// 5. Create New Document
router.post('/', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar', 'pengelola_pangan'), (req, res) => {
    const { business_unit_id, document_type, title, document_number, first_party_name, first_party_role, second_party_name, second_party_id_number, second_party_phone, second_party_address, related_unit_code, effective_date, expiry_date, financial_value, content, terms, status } = req.body;
    if (!document_type || !title || !second_party_name || !effective_date || !content) {
        return res.status(400).json({ error: 'Lengkapi data wajib: Jenis dokumen, Judul, Pihak Kedua, Tanggal, dan Isi Dokumen' });
    }
    const org = database_1.query.get('SELECT * FROM organizations LIMIT 1');
    const id = (0, uuid_1.v4)();
    // Generate formal document number if not provided
    let docNumber = document_number;
    if (!docNumber) {
        const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
        const curMonth = romanMonths[new Date().getMonth()];
        const curYear = new Date().getFullYear();
        const count = (database_1.query.get('SELECT COUNT(*) as c FROM legal_documents')?.c || 0) + 1;
        const pad = count.toString().padStart(3, '0');
        let codePrefix = 'SPK-PSR';
        if (document_type === 'aturan_pedagang')
            codePrefix = 'TATIB-PSR';
        else if (document_type === 'perjanjian_jual_beli')
            codePrefix = 'PJB-PNG';
        else if (document_type === 'kemitraan')
            codePrefix = 'MOU-KMT';
        else if (document_type === 'surat_peringatan')
            codePrefix = 'SP-1';
        else if (document_type === 'bast')
            codePrefix = 'BAST';
        docNumber = `${pad}/${codePrefix}/BUMD-SKM/${curMonth}/${curYear}`;
    }
    database_1.query.run(`
    INSERT INTO legal_documents (
      id, organization_id, business_unit_id, document_number, document_type, title,
      first_party_name, first_party_role, second_party_name, second_party_id_number,
      second_party_phone, second_party_address, related_unit_code, effective_date, expiry_date,
      financial_value, content, terms, status, signed_first_party, signed_second_party, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
        id,
        org.id,
        business_unit_id || null,
        docNumber,
        document_type,
        title,
        first_party_name || org?.director_name || org?.leader_name || 'H. Rahmat Hidayat',
        first_party_role || org?.director_title || (org?.name ? `Direktur BUMDesa "${org.name}"` : 'Direktur BUMDesa'),
        second_party_name,
        second_party_id_number || null,
        second_party_phone || null,
        second_party_address || null,
        related_unit_code || null,
        effective_date,
        expiry_date || null,
        Number(financial_value || 0),
        content,
        typeof terms === 'string' ? terms : JSON.stringify(terms || []),
        status || 'draft',
        0,
        0,
        req.user?.id || null
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'CREATE_DOCUMENT', 'legal_documents', id, `Penerbitan surat/perjanjian baru No. ${docNumber}: ${title} untuk ${second_party_name}`);
    res.json({
        message: 'Dokumen surat / perjanjian berhasil diterbitkan',
        id,
        document_number: docNumber
    });
});
// 6. Update Document
router.put('/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara', 'petugas_pasar', 'pengelola_pangan'), (req, res) => {
    const { id } = req.params;
    const existing = database_1.query.get('SELECT * FROM legal_documents WHERE id = ?', [id]);
    if (!existing) {
        return res.status(404).json({ error: 'Dokumen tidak ditemukan' });
    }
    const { title, second_party_name, second_party_id_number, second_party_phone, second_party_address, related_unit_code, effective_date, expiry_date, financial_value, content, terms, status } = req.body;
    database_1.query.run(`
    UPDATE legal_documents SET
      title = COALESCE(?, title),
      second_party_name = COALESCE(?, second_party_name),
      second_party_id_number = COALESCE(?, second_party_id_number),
      second_party_phone = COALESCE(?, second_party_phone),
      second_party_address = COALESCE(?, second_party_address),
      related_unit_code = COALESCE(?, related_unit_code),
      effective_date = COALESCE(?, effective_date),
      expiry_date = COALESCE(?, expiry_date),
      financial_value = COALESCE(?, financial_value),
      content = COALESCE(?, content),
      terms = COALESCE(?, terms),
      status = COALESCE(?, status),
      updated_at = datetime('now')
    WHERE id = ?
  `, [
        title,
        second_party_name,
        second_party_id_number,
        second_party_phone,
        second_party_address,
        related_unit_code,
        effective_date,
        expiry_date,
        financial_value,
        content,
        typeof terms === 'string' ? terms : terms ? JSON.stringify(terms) : null,
        status,
        id
    ]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'UPDATE_DOCUMENT', 'legal_documents', id, `Perubahan isi dokumen ${existing.document_number}`);
    res.json({ message: 'Dokumen berhasil diperbarui' });
});
// 7. Sign Document (Penandatanganan Elektronik / Berita Acara Pengesahan)
router.post('/:id/sign', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur', 'bendahara'), (req, res) => {
    const { id } = req.params;
    const { party } = req.body; // 'first_party' or 'second_party' or 'both'
    const doc = database_1.query.get('SELECT * FROM legal_documents WHERE id = ?', [id]);
    if (!doc) {
        return res.status(404).json({ error: 'Dokumen tidak ditemukan' });
    }
    let signedFirst = doc.signed_first_party;
    let signedSecond = doc.signed_second_party;
    if (party === 'first_party' || party === 'both')
        signedFirst = 1;
    if (party === 'second_party' || party === 'both')
        signedSecond = 1;
    const nextStatus = (signedFirst && signedSecond) ? 'ditandatangani' : 'diterbitkan';
    database_1.query.run(`
    UPDATE legal_documents SET
      signed_first_party = ?,
      signed_second_party = ?,
      status = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `, [signedFirst, signedSecond, nextStatus, id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'SIGN_DOCUMENT', 'legal_documents', id, `Pengesahan tanda tangan dokumen ${doc.document_number} status '${nextStatus}'`);
    res.json({
        message: `Dokumen ${doc.document_number} berhasil disahkan dan bertatus '${nextStatus}'`,
        status: nextStatus,
        signed_first_party: signedFirst,
        signed_second_party: signedSecond
    });
});
// 8. Delete Document
router.delete('/:id', auth_middleware_1.authMiddleware, (0, auth_middleware_1.requireRole)('admin', 'direktur'), (req, res) => {
    const { id } = req.params;
    const doc = database_1.query.get('SELECT * FROM legal_documents WHERE id = ?', [id]);
    if (!doc) {
        return res.status(404).json({ error: 'Dokumen tidak ditemukan' });
    }
    database_1.query.run('DELETE FROM legal_documents WHERE id = ?', [id]);
    (0, audit_middleware_1.recordAuditLog)(req.user?.id || null, 'DELETE_DOCUMENT', 'legal_documents', id, `Menghapus dokumen surat ${doc.document_number}: ${doc.title}`);
    res.json({ message: 'Dokumen berhasil dihapus' });
});
exports.default = router;

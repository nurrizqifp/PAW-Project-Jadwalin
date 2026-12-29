# Jadwalin — Laporan praktikum PAW Week 15

**Resya — Dokumentasi dan Integrasi**

29 Desember 2026 · Branch `week15-dokumentasi` · Commit dasar `7b0300e`

## 1. Identitas Project dan Deskripsi Aplikasi

**Jadwalin — AI Powered Smart Course Scheduling** membantu program studi TI UMY menyusun jadwal, memeriksa konflik, mengelola preferensi dosen dan merencanakan Pra-KRS. Express.js melayani halaman EJS serta API. Sequelize mengakses PostgreSQL, Zod memvalidasi input dan Vitest bersama Supertest menguji aplikasi. Lihat [panduan instalasi](../README.md), [tampilan masuk](../docs/images/login%20page.jpeg) dan [daftar jadwal](../docs/images/list%20schedule.jpeg).

![Formulir penambahan dosen](../docs/images/create%20dosen.png)

## 2. Kondisi Awal Aplikasi

Peninjauan kode mengacu pada commit `a7081fa`. Perubahan sampai `7b0300e` hanya mencakup README. [Express](../app.js) memasang middleware sebelum [router](../routes/index.js) meneruskan permintaan ke halaman atau API. Pengendali menggunakan model dan layanan penjadwalan. Sebagian pembacaan masih memakai data statis. Rute ganda menyulitkan penentuan fungsi yang menangani permintaan dan logger awal belum mengaitkan permintaan melalui ID.

### Identifikasi branch dan lokasi bukti

Setelah `git fetch origin`, audit mencatat commit terakhir setiap branch remote. Baris terakhir menunjukkan branch lokal aktif. Penilaian kontribusi pada bagian 10 juga mencakup branch khusus Week 15, berkas lokal dan bukti Google Drive. Ketiadaan laporan di branch pribadi tidak menentukan status pekerjaan anggota.

| Branch | Jenis dan anggota | Commit terakhir | Hasil pemeriksaan dan lokasi bukti |
|---|---|---|---|
| `origin/main` | Utama tim | `7b0300e` | Tangkapan layar monitoring di README |
| `origin/yuum` | Pribadi Haidar | `ab5d263` | Laporan Week 15 tidak ditemukan di sini. Lihat branch khusus review |
| `origin/week15-code-review` | Khusus Week 15 · Haidar | `6c047e1` | `tugas/week15-tugas.md` berisi review dan rencana dua sesi |
| `origin/iqi` | Pribadi Iqi | `6779613` | Commit terakhir mendokumentasikan pengujian keamanan Week 12. Lihat branch khusus refactoring |
| `origin/week15-refactoring` | Khusus Week 15 · Iqi | `360e492` | Review, kode sesi 1, pengujian dan `tugas/week15-refactoring-1.md` |
| `origin/bims` | Pribadi Bims | `aa80d17` | Laporan E2E tidak ditemukan di sini. Video diserahkan melalui Google Drive |
| `origin/nanaa` | Pribadi Nana | `cc22b44` | Implementasi monitoring, pengujian, `hasil.md` dan `APIDocumentation.md` |
| `origin/fadil` | Pribadi Fadil | `6671aef` | Skrip uji beban, analisis log, uji unit dan `docs/week15-load-testing.md` |
| `origin/resya` | Pribadi Resya | `bd408fc` | Laporan Week 15 tidak ditemukan di sini. Lihat branch lokal dokumentasi |
| `week15-dokumentasi` | Khusus Week 15 · Resya (lokal aktif) | `7b0300e` | HEAD sama dengan `origin/main`. Perubahan README, JSDoc dan laporan masih lokal |

## 3. Hasil Code Review Bersama Asisten

Haidar Yahya Mudhofar (20240140093) menyusun [review asli](./week15-code-review.md) (salinan dari `origin/week15-code-review` `6c047e1`). [Issue #1](https://github.com/nurrizqifp/PAW-Project-Jadwalin/issues/1) dan [PR #2](https://github.com/nurrizqifp/PAW-Project-Jadwalin/pull/2) merupakan referensi kelompok. Persetujuan asisten dan status PR **BELUM TERVERIFIKASI**.

| Temuan dan prioritas | Lokasi awal | Dampak | Rekomendasi dan status |
|---|---|---|---|
| CR-01 · Kritis | [auth.js](../middlewares/auth.js), [apiController.js](../controllers/apiController.js) | Rahasia cadangan, pergantian peran dan akses preferensi lintas dosen berisiko membuka akses tanpa izin | Wajibkan rahasia produksi, batasi pergantian peran dan periksa pemilik. Ada di sesi 1 |
| CR-02 · Tinggi | [app.js klien](../public/js/app.js), toast | Pesan URL yang dirender sebagai HTML berisiko XSS | Gunakan `textContent` dan daftar tipe yang diizinkan. Ada di sesi 1 |
| CR-03 · Tinggi | [routes/api.js](../routes/api.js), apiController dan [homeController](../controllers/homeController.js) | Definisi `backupPostgres` ganda dan rute tertutup dapat membuat perubahan tidak berlaku | Pertahankan satu handler, lepaskan pemasangan rute ganda dan hapus controller mati. Ada di sesi 1 |
| CR-04 · Tinggi | apiController, operasi hapus dan preferensi | ID tidak valid, referensi kosong dan galat DB dapat memicu 500 atau membocorkan detail | Validasi ID positif, tangani nilai kosong, petakan galat dan catat kegagalan. Perbaikan terarah di sesi 1 |
| CR-05 · Sedang–tinggi | [baseDataHelper](../controllers/baseDataHelper.js), `updatePeriode`, [config](../config/index.js) | Pemuatan seluruh tabel, pembaruan N+1 dan pembacaan dotenv berulang menambah pekerjaan | Muat data sesuai halaman, perbarui massal dalam transaksi dan baca konfigurasi sekali. Masih terbuka |
| CR-06 · Sedang | apiController, pembacaan jadwal, master dan aturan | Data memori dapat tertinggal dari perubahan PostgreSQL | Satukan sumber baca melalui PostgreSQL dengan mekanisme cadangan terkendali. Masih terbuka |

## 4. Refactoring Sesi 1 dan Sesi 2

### Sesi 1 — Iqi — Nur Rizqi Febriansyah Putra (20240140056)

Perbandingan dengan [laporan sesi 1](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/360e492790cdceb22d5769add425bfe45831afe5/tugas/week15-refactoring-1.md) dan kode `360e492` mengonfirmasi perubahan berikut. Branch aktif belum memuat perbaikan CR-01 hingga CR-04.

| Commit | Sebelum | Sesudah dan tujuan |
|---|---|---|
| [6c000b9](https://github.com/nurrizqifp/PAW-Project-Jadwalin/commit/6c000b9) | `middlewares/auth.js` mengizinkan pergantian peran saat nonproduksi dan `public/js/app.js` menyisipkan HTML | Tolak rahasia kosong atau penanda bawaan di produksi, syaratkan `ALLOW_DEV_ROLE_SWITCH` di luar produksi dan render pesan sebagai teks untuk membatasi penyalahgunaan |
| [030cff3](https://github.com/nurrizqifp/PAW-Project-Jadwalin/commit/030cff3) | CRUD berulang, kepemilikan tidak diperiksa, dua definisi pencadangan dan rute tumpang tindih | `controllers/apiController.js` memusatkan penghapusan, memvalidasi ID, memeriksa `refId`, menangani data kosong, mencatat galat dan memetakan konflik FK ke 409. `routes/api.js` melepas dua router ganda dan `controllers/homeController.js` dihapus di branch tersebut |
| [ff62372](https://github.com/nurrizqifp/PAW-Project-Jadwalin/commit/ff62372) | 58 kasus awal | [Sembilan kasus integrasi tambahan](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/360e492790cdceb22d5769add425bfe45831afe5/tests/integration/refactoringSesi1.test.js) mencakup pergantian peran, kepemilikan, toast, ID, konflik FK, dosen tidak ditemukan dan cadangan SQL |
| [360e492](https://github.com/nurrizqifp/PAW-Project-Jadwalin/commit/360e492) | Hasil tersebar di commit | Laporan menyatukan perbandingan dan hasil 67/67 |

### Sesi 2 — Haidar

**BELUM TERVERIFIKASI.** Haidar telah mendokumentasikan rencana penanganan CR-05 dan CR-06. Audit belum menemukan commit implementasi, perbandingan kode sebelum dan sesudah perubahan, atau hasil pengujian khusus sesi 2.

## 5. Pengujian Ulang Setelah Refactoring

**PASS** berarti terverifikasi langsung sesuai lingkup pengujian. **DILAPORKAN PASS** berasal dari anggota. **BELUM TERVERIFIKASI** berarti bukti belum cukup. **FAIL** menunjukkan kondisi yang diuji tidak terpenuhi.

Audit menjalankan `npm test` dengan Node.js 22.14.0 dan npm 11.13.0 setelah `npm ci --ignore-scripts`. Dua versi remote diuji melalui arsip Git terpisah dengan dependensi yang sama. Worker awal terhambat di sandbox. Eksekusi ulang di luar sandbox memakai konfigurasi asli.

| Versi | Berkas lulus | Kasus lulus | Hasil |
|---|---:|---:|---|
| Branch aktif dengan JSDoc | 11/11 | 58/58 | PASS |
| Sesi 1 · `360e492` | 12/12 | 67/67 | PASS, sesuai laporan anggota |
| Monitoring · `cc22b44` | 12/12 | 62/62 | PASS, termasuk empat kasus monitoring |
| Gabungan lokal `main` (setelah merge seluruh progres Week 15) | 15/15 | 80/80 | PASS (`refactoringSesi1`, `monitoring`, `loadTest`, `analyzeLogs` + 11 suite lama) |

Seluruh kasus dalam rangkaian pengujian sesi 1 maupun pengujian gabungan di `main` lulus tanpa regresi. Jumlah kasus antarversi tidak dijumlahkan karena cakupannya bertumpang tindih. Pengujian manual menyeluruh melalui antarmuka setelah refactoring **BELUM TERVERIFIKASI**.

**Pra-KRS.** Pemanggilan langsung `simpanPrakrs` pada branch aktif dengan `{semester: 3, kodePeminatan: 'ALL'}` menghasilkan status 400. Validasi menolak nilai tersebut sesuai skema. [Controller](../controllers/apiController.js) menerima `SE` atau `NS` jika `kodePeminatan` disertakan. [Formulir](../views/mahasiswa/prakrs.ejs) menggunakan `ALL` untuk filter, sedangkan penyimpanan mengirim `INITIAL_PEMINATAN` dari profil. Skema pembatas masih ada di sesi 1. Penyebab kegagalan melalui antarmuka dan status perbaikannya **BELUM TERVERIFIKASI**. Saat menguji ulang, rekam data yang dikirim dan respons server untuk setiap pilihan filter dengan akun yang sama.

## 6. E2E Testing dan Tautan Video

### Pengujian awal oleh Bims

Bims (Bima Eka Setiawan, 20240140089) menyerahkan [video pengujian awal](https://drive.google.com/file/d/1b0s4b1vV_3MCgMKsoGV5xPYPpgcI2VYs/view?usp=sharing) melalui Google Drive dan melaporkan durasi 15 menit 44 detik. Metadata mengonfirmasi keberadaan berkas `PAW_Vidio.mp4`. Isi video, durasi, versi aplikasi, dan data awal belum diverifikasi secara mandiri.

Bims melaporkan kegagalan penyimpanan Pra-KRS pada skenario 16. Untuk 17 skenario lainnya, daftar yang diterima menjelaskan cakupan pengujian tanpa hasil per langkah.

| No. | Skenario dan hasil yang diharapkan | Hasil awal menurut Bims |
|---:|---|---|
| 1 | Halaman publik terbuka | Hasil belum dirinci |
| 2 | Login admin membuka sesi | Hasil belum dirinci |
| 3 | Dasbor analitik tampil | Hasil belum dirinci |
| 4 | CRUD dosen, mata kuliah, ruang, dan laboratorium tersimpan | Hasil belum dirinci |
| 5 | Masukan tidak valid ditolak | Hasil belum dirinci |
| 6 | Periode akademik bertambah | Hasil belum dirinci |
| 7 | Aturan wajib dan preferensi dapat diatur | Hasil belum dirinci |
| 8 | Solver menghasilkan jadwal | Hasil belum dirinci |
| 9 | Konflik terdeteksi | Hasil belum dirinci |
| 10 | Jadwal hasil revisi bebas konflik | Hasil belum dirinci |
| 11 | Jadwal dipublikasikan | Hasil belum dirinci |
| 12 | CSV dapat diunduh | Hasil belum dirinci |
| 13 | Login dosen membuka sesi | Hasil belum dirinci |
| 14 | Preferensi mengajar tersimpan | Hasil belum dirinci |
| 15 | Login mahasiswa membuka sesi | Hasil belum dirinci |
| 16 | Penyusunan dan penyimpanan Pra-KRS | **FAIL** — HTTP 400 saat memilih `Semua Peminatan` |
| 17 | Bentrok Pra-KRS terdeteksi | Hasil belum dirinci |
| 18 | Asisten AI Pra-KRS merespons | Hasil belum dirinci |

### Pengujian ulang setelah refactoring

**BELUM TERVERIFIKASI** untuk seluruh 18 skenario. Pemeriksaan langsung pada bagian 5 mengonfirmasi bahwa pengendali menolak `ALL` dengan HTTP 400. Pengujian ulang melalui antarmuka masih diperlukan untuk memastikan nilai yang dikirim saat pengguna memilih `Semua Peminatan`.

## 7. Performance Monitoring dan Request Logging

Pada branch aktif, [logger](../middlewares/logger.js) mengukur waktu dengan `process.hrtime.bigint()` dan menulis status, durasi, waktu WIB, metode, URL dan IP saat `finish`. [14 tangkapan layar untuk sembilan butir monitoring di README](../README.md#performance-monitoring--request-logging) berasal dari Nana. Keberadaan tautan diperiksa. Isi gambar eksternal belum divalidasi secara independen.

Pada `cc22b44`, [requestId.js](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/cc22b447b0d6b98139a307b6e235e3156e58c2a0/middlewares/requestId.js) mempertahankan ID valid atau membuat UUID, lalu mengembalikan `X-Request-Id`. [Logger](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/cc22b447b0d6b98139a307b6e235e3156e58c2a0/middlewares/logger.js) menyertakan ID dalam tabel. [Router](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/cc22b447b0d6b98139a307b6e235e3156e58c2a0/routes/index.js) memeriksa proses melalui `/health` dan koneksi Sequelize melalui `/ready`. Ketiga tambahan ini belum tersedia di branch aktif.

**Log aktual dari arsip monitoring** setelah empat permintaan GET melalui Supertest, diambil dari `logs/logger.md`. Angka ilustrasi di [hasil.md](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/cc22b447b0d6b98139a307b6e235e3156e58c2a0/hasil.md) tidak dipakai.

| Waktu WIB | ID permintaan | Metode | URL | Status | Durasi | IP |
|---|---|---|---|---:|---:|---|
| 29/12/2026, 20.47.10 | d908520e-ed49-4cc9-8544-35b8911b27fd | GET | /health | 200 | 2.6 ms | 127.0.0.1 |
| 29/12/2026, 20.47.11 | 02ee6a23-77e0-4333-8b6e-fa4181b4b2b8 | GET | /api/status | 200 | 10.2 ms | 127.0.0.1 |
| 29/12/2026, 20.47.11 | 320462ff-ed0d-425a-9629-52332ad37f0b | GET | /api/not-found | 404 | 2.0 ms | 127.0.0.1 |
| 29/12/2026, 20.47.11 | 03d7e00f-1887-4228-afb5-a4519d59da5a | GET | /ready | 503 | 1.7 ms | 127.0.0.1 |

**PASS** untuk kesehatan proses, API normal, penanganan 404 dan kecocokan ID header dengan log. **FAIL** untuk kesiapan basis data lokal karena `ECONNREFUSED` pada `127.0.0.1:5432`. Respons 503 sesuai penanganan kegagalan. Kesiapan dengan basis data aktif **DILAPORKAN PASS** oleh Nana. [Tes monitoring](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/cc22b447b0d6b98139a307b6e235e3156e58c2a0/tests/integration/monitoring.test.js) tidak menguji koneksi basis data aktif.

## 8. Load Testing serta Analisis Log dan Error

Fadil menyerahkan [laporan asli](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/6671aef48a1b5fefca018f2e8e152bb7f753d684/docs/week15-load-testing.md) dan kode pada `origin/fadil` di commit `6671aef`, turunan `cc22b44`. Commit tersebut belum masuk ke `origin/main` (`7b0300e`). Angka berikut berasal dari laporan Fadil tanggal 29 Desember 2026. Audit memeriksa kode dan uji unit tanpa mengulang uji beban. Log mentah `logs/logger.md` tidak disertakan dalam commit.

### Konfigurasi dan cakupan

Fadil menjalankan `node app.js` dengan Node.js 26.13.1 dan `NODE_ENV=development` di `http://localhost:3000`. Klien mengirim permintaan GET dengan HTTP Keep-Alive aktif, `maxSockets` sesuai konkurensi dan batas waktu 5.000 ms. Pemeriksaan awal menghasilkan 200 untuk `/health` dan 503 untuk `/ready` karena PostgreSQL tidak aktif. **Respons 503 tersebut berada di luar 1.800 permintaan uji beban.** Halaman `/` dan `/api/status` memakai `memory-fallback` sehingga hasil ini belum mengukur kinerja kueri atau kumpulan koneksi PostgreSQL.

Pada branch Fadil, `npm run test:load` menjalankan [skrip beban](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/6671aef48a1b5fefca018f2e8e152bb7f753d684/scripts/load-test.js) berbasis HTTP/HTTPS bawaan Node.js. Skrip mengukur latensi klien dengan `process.hrtime.bigint()` dan menghitung persentil dengan metode *nearest-rank*. Perintah `npm run analyze:logs` menjalankan [analisis log](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/6671aef48a1b5fefca018f2e8e152bb7f753d684/scripts/analyze-logs.js) yang dapat menyaring awalan `X-Request-Id`.

### Latensi klien dan permintaan per detik

Setiap baris menunjukkan satu endpoint dalam satu skenario. Kolom HTTP 200 memuat jumlah respons sukses. RPS adalah jumlah permintaan per detik.

| Skenario | Endpoint | Konkurensi | Permintaan | HTTP 200 | p50 (ms) | p95 (ms) | p99 (ms) | RPS |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `w15c10` | `/health` | 10 | 100 | 100 | 8,69 | 41,55 | 44,91 | 632,10 |
| `w15main` | `/health` | 20 | 200 | 200 | 15,20 | 37,39 | 39,71 | 985,00 |
| `w15c50` | `/health` | 50 | 500 | 500 | 26,36 | 67,77 | 73,73 | 1.435,65 |
| `w15c10` | `/` | 10 | 100 | 100 | 175,46 | 205,62 | 222,59 | 55,96 |
| `w15main` | `/` | 20 | 200 | 200 | 353,72 | 970,88 | 972,86 | 47,26 |
| `w15c50` | `/` | 50 | 500 | 500 | 832,82 | 1.834,94 | 2.155,99 | 54,30 |
| `w15main` | `/api/status` | 20 | 200 | 200 | 160,30 | 171,39 | 200,62 | 120,03 |

### Status HTTP dan analisis galat

| Skenario | HTTP 200 (2xx) | 4xx | 5xx | Timeout | Galat jaringan |
|---|---:|---:|---:|---:|---:|
| `w15c10` | 200 | 0 | 0 | 0 | 0 |
| `w15main` | 600 | 0 | 0 | 0 | 0 |
| `w15c50` | 1.000 | 0 | 0 | 0 | 0 |
| **Total** | **1.800** | **0** | **0** | **0** | **0** |

**DILAPORKAN PASS** — seluruh 1.800 permintaan berhasil tanpa galat. Fadil mencocokkan 600/600 baris log untuk `w15main` dan 1.800/1.800 untuk awalan `w15`. Tidak ada galat HTTP berulang dalam sampel tersebut.

- **Halaman utama melambat.** Saat konkurensi naik dari 10 ke 50, p50 `/` meningkat dari 175,46 menjadi 832,82 ms, sementara kapasitas terukur tetap sekitar 47–56 RPS. Pada `/health`, laju naik dari 632,10 menjadi 1.435,65 RPS. Untuk `/` pada `w15main`, p50 dan p95 sisi server mencapai 17,20 dan 946,90 ms. Fadil menduga pemuatan data, validasi jadwal, render EJS dan pemeriksaan awal basis data berkontribusi terhadap antrean. Dampak masing-masing belum diukur terpisah.
- **Pembacaan konfigurasi berulang.** Dari 2.005 baris `stderr`, Fadil mencatat 2.002 pesan pemuatan dotenv. Getter `geminiApiKey` dan `geminiModel` di [config/index.js](../config/index.js) memanggil `dotenv.config({ override: true })` berulang kali sehingga menambah pekerjaan I/O sinkron. Tiga pesan lain berkaitan dengan koneksi basis data saat startup, kegagalan Telegram dan pemeriksaan kesiapan.
- **Format log bercampur.** Header lama memiliki enam kolom. Dari 3.981 baris log keseluruhan, 309 memakai enam kolom dan 3.672 memakai tujuh kolom setelah penambahan `Request ID`. Skrip membaca kedua format. Saat integrasi, pertahankan riwayat lama dan selaraskan header untuk data baru.

### Verifikasi skrip

[Uji unit beban](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/6671aef48a1b5fefca018f2e8e152bb7f753d684/tests/unit/scripts/loadTest.test.js) mencakup persentil, argumen, ID permintaan, status HTTP dan timeout. [Unit test analisis](https://github.com/nurrizqifp/PAW-Project-Jadwalin/blob/6671aef48a1b5fefca018f2e8e152bb7f753d684/tests/unit/scripts/analyzeLogs.test.js) mencakup kedua format log, penyaringan ID dan pengelompokan galat. **DILAPORKAN PASS** — Fadil melaporkan `npm test` lulus 14/14 berkas dan 71/71 kasus dalam 5,04 detik pada branch `fadil`. Angka ini belum diuji ulang pada branch integrasi.

## 9. Implementasi JSDoc

Fungsi anonim yang diekspor oleh [middlewares/logger.js](../middlewares/logger.js) dipasang sebagai `app.use(logger)`. Middleware mendaftarkan fungsi untuk menangani peristiwa `finish`, lalu memanggil `next()`. Setelah respons selesai, fungsi tersebut menghitung durasi dan menulis log secara asinkron.

Sebelum perubahan, deklarasi tidak memiliki JSDoc.

```js
module.exports = (req, res, next) => {
```

Sesudah perubahan, deklarasi dan isi fungsi tetap sama.

```js
/**
 * Mengukur durasi permintaan dan mencatatnya ke berkas Markdown saat respons selesai.
 * @param {import('express').Request} req Permintaan HTTP beserta URL dan alamat klien.
 * @param {import('express').Response} res Respons yang memancarkan peristiwa finish.
 * @param {import('express').NextFunction} next Penerus ke middleware berikutnya.
 * @returns {void} Meneruskan permintaan tanpa menunggu penulisan log.
 */
module.exports = (req, res, next) => {
```

Galat penulisan ditangani melalui callback sehingga tidak dicantumkan sebagai `@throws` sinkron.

## 10. Pembaruan README, Integrasi Hasil, dan Kesimpulan

[README](../README.md) kini membedakan target PRD dan fitur aktual, menjelaskan konfigurasi, migrasi, peran serta Vitest dan mempertahankan bukti CRUD dan monitoring. Entri `/api/produk` dan `produkModel.js` tidak ditemukan pada versi aktif. Struktur baru menunjukkan halaman EJS per peran dan layanan terpisah.

### Kontribusi anggota dan status integrasi

Status integrasi diperbarui setelah seluruh progres Week 15 digabungkan ke branch lokal **`main`** (melalui merge `origin/week15-refactoring`, cherry-pick `cc22b44` & `6671aef`, dan merge `origin/week15-dokumentasi` dengan laporan asli Haidar disimpan di [week15-code-review.md](./week15-code-review.md)). Kolom verifikasi membedakan pemeriksaan langsung dari hasil yang dilaporkan anggota.

| Anggota | Tanggung jawab | Lokasi bukti | Hasil verifikasi | Integrasi ke `main` lokal |
|---|---|---|---|---|
| Haidar (`yuum`) | Code Review dan Refactoring Sesi 2 | [week15-code-review.md](./week15-code-review.md) (bagian 3–4) | Review terverifikasi. Konfirmasi asisten dan pelaksanaan sesi 2 **BELUM TERVERIFIKASI** | Review `6c047e1` sudah masuk (`888ba9b` + `0590ed8`). Sesi 2 belum ada |
| Iqi (`iqi`) | Refactoring Sesi 1 | [week15-refactoring-1.md](./week15-refactoring-1.md) (bagian 4–5) | Kode diperiksa dan lulus dalam suite gabungan 80/80 | Sudah masuk (`888ba9b`) |
| Bims (`bims`) | E2E Testing | [Video Google Drive](https://drive.google.com/file/d/1b0s4b1vV_3MCgMKsoGV5xPYPpgcI2VYs/view?usp=sharing) (bagian 6) | Video sudah diserahkan dan metadata dikonfirmasi. Hasil per skenario serta uji ulang **BELUM TERVERIFIKASI** | Video disimpan di luar Git |
| Nana (`nanaa`) | Monitoring dan Logging | `middlewares/requestId.js`, `routes/index.js`, README (bagian 7) | Lulus dalam suite gabungan 80/80. Kesiapan PostgreSQL aktif masih **DILAPORKAN PASS** | Tangkapan layar (`7b0300e`) dan implementasi `cc22b44` (`b5fe41c`) sudah masuk |
| Fadil (`fadil`) | Load Testing dan Analisis Error | [docs/week15-load-testing.md](../docs/week15-load-testing.md) (bagian 8) | Skrip & unit test lulus dalam suite gabungan 80/80. Uji beban 1.800 req dilaporkan Fadil sukses | Sudah masuk (`e102717`) |
| Resya (`resya`) | Dokumentasi dan Integrasi | [README](../README.md), [JSDoc](../middlewares/logger.js) dan laporan ini | Dokumentasi disusun dan lulus dalam suite gabungan 80/80 | Sudah masuk (`0590ed8`) |

### Daftar periksa finalisasi

- [x] Audit branch, pemetaan enam temuan dan verifikasi sesi 1.
- [x] Pemeriksaan rute, dokumentasi logger dan pelestarian tautan gambar.
- [x] Pengujian otomatis tiga versi dan pencatatan log monitoring.
- [ ] Lampirkan hasil sesi 2, konfirmasi review asisten dan uji versi gabungan.
- [ ] Konfirmasi hasil video, pengujian ulang Pra-KRS dan kesiapan PostgreSQL aktif.
- [x] Laporan uji beban dan analisis galat Fadil telah dirangkum pada bagian 8.
- [ ] Verifikasi hasil versi gabungan dengan PostgreSQL aktif dan periksa keselarasan kolom log.

Resya telah merangkum bukti yang tersedia. Verifikasi akhir masih memerlukan bukti implementasi sesi 2, hasil pengujian ulang E2E, dan pengujian versi gabungan dengan PostgreSQL aktif.

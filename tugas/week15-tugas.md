# Laporan Code Review & Rencana Refactoring — Week 15

## Identitas

- **Nama:** Haidar Yahya Mudhofar
- **NIM:** 20240140093
- **Peran:** Koordinator / Code Reviewer
- **Repository:** https://github.com/nurrizqifp/PAW-Project-Jadwalin
- **Tanggal Review:** 29 Desember 2026
- **Commit Baseline:** `a7081fa` (`Week14(telegram): merge telegram bot integration from origin/fadil into main`)
- **Issue Pelacakan:** [#1 — [Week 15] Code Review & Rencana Refactoring (Sesi 1 & Sesi 2)](https://github.com/nurrizqifp/PAW-Project-Jadwalin/issues/1)
- **Status Kode:** Belum diubah (*Read-Only Audit* pra-refactoring)

---

## 1. Struktur Folder & Alur Kerja Aplikasi

Aplikasi **Jadwalin** menggunakan arsitektur **MVC + Service Layer** berbasis **Express.js 5**, **EJS**, **Sequelize (PostgreSQL)**, **JWT + RBAC**, **Zod**, **Google Gemini API**, dan **Telegram Bot** (`node-telegram-bot-api`).

> **Catatan:** Struktur di `README.md` sudah tertinggal (masih mencerminkan kondisi Week 7–8). Berikut adalah pemetaan struktur folder aktual pada commit baseline `a7081fa`:

| Folder / File | Peran & Tanggung Jawab |
|---|---|
| `app.js` | *Entry point* server Express: konfigurasi view engine EJS, security headers (CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), body/cookie parser, logger HTTP, routing utama, handler 404/500, koneksi DB, serta lifecycle start/stop Telegram Bot. |
| `config/` | Pengaturan environment (`index.js`), kredensial DB per env (`config.js`), inisialisasi Sequelize (`database.js`), dan instance singleton bot (`telegram.js`). |
| `middlewares/` | Verifikasi JWT (`auth.js`), pembatasan peran/RBAC (`rbac.js`), dan pencatatan request ke `logs/logger.md` (`logger.js`). |
| `routes/` | Agregator (`index.js`), halaman web EJS (`web.js`), dan REST API (`api.js` + sub-router `routes/api/*`). |
| `controllers/` | Logika halaman web (`publicController.js`, `mahasiswaController.js`, `dosenController.js`, `adminController.js`), agregator data tampilan (`baseDataHelper.js`), autentikasi (`authController.js`), serta handler REST API (`apiController.js`, `jadwalController.js`, `constraintController.js`, `notifikasiController.js`). |
| `services/` | Logika bisnis inti: AI Solver & fallback deterministik lokal (`aiSolverService.js`), notifikasi per pengguna (`notifikasiService.js`), ringkasan status bersama (`jadwalSummaryService.js`), dan pengirim pesan Telegram fail-safe (`telegramService.js`). |
| `models/`, `migrations/`, `seeders/` | 13 model Sequelize PostgreSQL (`models/index.js`) ditambah 3 model memori statis *fallback* (`masterModel.js`, `jadwalModel.js`, `constraintModel.js`). |
| `bot/` | Telegram Bot berbasis Long Polling (`bot.js`) dengan 4 perintah khusus admin (`/start`, `/status`, `/preferensi`, `/konflik`). |
| `views/` & `public/` | Template EJS (publik, auth, mahasiswa, dosen, admin, error, partials) serta aset frontend (`public/js/app.js`, `table-pagination.js`, `main.css`). |
| `utils/` | Fungsi bantu format/response (`helpers.js`) dan sanitasi/HTML escaping (`sanitize.js`). |
| `tests/` | Unit & integration test berbasis Vitest + Supertest (mencakup auth, RBAC, jadwal, AI solver, security, dan Telegram bot). |

### Alur Kerja Aplikasi

1. **Alur Halaman Web (SSR EJS)**:
   `Browser` → `app.js` (security headers, parser, logger) → `routes/web.js` → `optionalAuth` atau `verifyToken` + `authorizeRole` → Controller peran → `baseDataHelper.js` (mengambil data PostgreSQL atau fallback memori + validasi konflik) → `res.render('views/...')`.
2. **Alur REST API (`/api/*`)**:
   `Client JS` (`JadwalinUI.apiFetch`) → `routes/api.js` → `verifyToken` + `authorizeRole` → Controller (validasi input via **Zod**) → Operasi database Sequelize / Service (`aiSolverService`, `notifikasiService`, `telegramService`) → JSON Response.
3. **Alur Telegram Bot**:
   Saat server dijalankan langsung di `app.js:85`, `startBot()` mengaktifkan *long polling*. Perintah masuk diverifikasi lewat `telegramService.isAdminChat(chatId)` lalu memanggil `jadwalSummaryService.js`. Sebaliknya, aksi bisnis web (simpan preferensi, simpan Pra-KRS, revisi slot, publikasi) memicu notifikasi keluar secara *fail-safe* sehingga gangguan Telegram tidak menggagalkan transaksi web.

---

## 2. Hasil Pemeriksaan (Kualitas Kode, Keamanan, Efisiensi, & Error Handling)

### Hal yang Sudah Baik
- Hashing password sudah menggunakan `bcryptjs` dengan hook otomatis pada `models/User.js:49-63`.
- Cookie JWT sudah menyertakan `httpOnly: true` dan `sameSite: 'lax'`.
- Sebagian besar endpoint sudah memvalidasi input menggunakan skema **Zod**, dan query Sequelize memakai parameter binding sehingga aman dari SQL Injection klasik.
- Security HTTP headers (`X-Content-Type-Options`, `X-Frame-Options`, `CSP`, `Referrer-Policy`) sudah terpasang di `app.js:18-28`.
- Modul `notifikasiService.js`, `telegramService.js`, `jadwalController.js`, dan `constraintController.js` terstruktur cukup modular dan rapi.

### Evaluasi 4 Aspek Utama
1. **Keamanan (*Security*)**: Ditemukan celah kritis berupa fallback `JWT_SECRET` hardcoded, *auth bypass* lewat query URL pada mode non-produksi, **IDOR** pada preferensi dosen, serta **Reflected DOM-Based XSS** pada komponen toast frontend.
2. **Kualitas Kode (*Code Quality*)**: Terdapat **God Controller** pada `controllers/apiController.js` (1.459 baris), fungsi `backupPostgres` terdefinisi ganda dalam file yang sama, **shadowed/dead routes** di `routes/api.js` yang menutupi `jadwalController.js` dan `constraintController.js`, serta dead file `homeController.js`.
3. **Efisiensi (*Performance*)**: Setiap render halaman web memicu *over-fetching* 9 query `findAll()` penuh + validasi konflik O(N^2) di `baseDataHelper.js`, terdapat pola **N+1 Query** pada `updatePeriode`, serta pembacaan ulang `.env` secara sinkron di setiap akses getter di `config/index.js`.
4. **Error Handling**: Sejumlah endpoint `DELETE` tidak memiliki `try/catch` maupun validasi parameter `:id`, berpotensi memicu error `NaN`/HTTP 500, potensi *null dereference* pada `targetDosen`, kebocoran pesan internal DB (`err.message`) ke client, dan blok `catch` kosong tanpa logging.

### Ringkasan Metrik Baseline
- Ukuran `controllers/apiController.js`: **1.459 baris** (God Controller, 2 definisi `backupPostgres`)
- Dead/Shadowed Controller: `jadwalController.js` (599 baris), `constraintController.js` (189 baris), `homeController.js` (43 baris)
- Query per page-render (`baseDataHelper.js`): **>= 9 query `findAll()`** + validasi konflik O(N^2)
- Status test environment lokal saat audit: `npm test` belum dapat dijalankan (`vitest` belum tersedia di `node_modules` lokal — perlu menjalankan `npm install` sebelum validasi pasca-refactoring).

---

## 3. Daftar Temuan Konkret Pra-Refactoring

### Tabel Ringkasan Temuan

| ID | Kategori | Tingkat | Lokasi File & Baris | Deskripsi Masalah | Rencana Perbaikan |
|---|---|---|---|---|---|
| **CR-01** | Keamanan (Auth & IDOR) | Kritis | `middlewares/auth.js:4, 22-58, 93-101`; `controllers/apiController.js:726-793` | Hardcoded fallback `JWT_SECRET`, bypass login via `?asRole`/`?role` di mode non-produksi, serta dosen dapat mengubah/menghapus preferensi dosen lain (IDOR). | Wajibkan `JWT_SECRET` di prod, kunci dev-switch via flag env eksplisit, tambahkan ownership check `refId` pada preferensi dosen. |
| **CR-02** | Keamanan (XSS) | Tinggi | `public/js/app.js:97-103, 243-250` | Parameter URL `?msg`/`?pesan` dirender langsung ke `toast.innerHTML` tanpa escaping (Reflected DOM-Based XSS). | Ubah rendering pesan toast menggunakan `textContent` dan whitelist tipe toast. |
| **CR-03** | Kualitas Kode / Arsitektur | Tinggi | `routes/api.js:18-52`; `controllers/apiController.js:971-1047, 1384-1459`; `controllers/homeController.js` | Rute modular `routes/api/jadwal.js` dan `routes/api/constraints.js` tertutup rute di `routes/api.js`; fungsi `backupPostgres` terdefinisi ganda; `homeController.js` tidak terpakai. | Hapus duplikasi `backupPostgres`, konsolidasikan routing ke satu controller aktif, hapus dead code. |
| **CR-04** | Error Handling | Tinggi | `controllers/apiController.js:628-721, 698, 740-746, 788-793, 1354` | Handler `DELETE` tanpa `try/catch` dan tanpa validasi `:id` (`NaN`), potensi null dereference `targetDosen`, kebocoran `err.message` DB, dan `catch` kosong. | Tambah helper validasi ID positif, bungkus `try/catch` terstandar, tangani error FK dengan 409, catat log pada catch. |
| **CR-05** | Efisiensi / Performa | Sedang-Tinggi | `controllers/baseDataHelper.js:49-77, 251`; `controllers/apiController.js:702-709`; `config/index.js:13-23` | Over-fetching 9 tabel penuh + validasi O(N^2) di setiap halaman, N+1 query di `updatePeriode`, serta `dotenv.config()` sinkron di setiap akses getter config. | Lazy/selective data loading per halaman, ubah update mahasiswa ke bulk/transaksi, hapus reload `.env` di getter. |
| **CR-06** | Konsistensi Data | Sedang | `controllers/apiController.js:166-179, 475-486, 720-724` | Endpoint GET API membaca memori statis, sementara mutasi & web SSR memakai PostgreSQL. | Satukan sumber baca API agar konsisten mengambil dari PostgreSQL (dengan fallback memori terkontrol). |

### Rincian Bukti Per Temuan

#### CR-01 — [Kritis · Keamanan] Hardcoded `JWT_SECRET`, Auth Bypass, & IDOR Preferensi Dosen
- **Hardcoded Fallback Secret** (`middlewares/auth.js:4`):
  `const JWT_SECRET = config.jwtSecret || process.env.JWT_SECRET || 'jadwalin_default_secret_key_ti_umy_2026';`
  Jika `JWT_SECRET` tidak terisi pada `.env` (termasuk saat deployment), siapa pun dapat memalsukan token JWT dengan role `admin`.
- **Auth Bypass / Role Impersonation** (`middlewares/auth.js:22-58, 93-101`):
  Selama `NODE_ENV !== 'production'` (default `'development'`), akses ke URL web maupun `/api/*` dengan `?asRole=admin` atau `?role=admin` langsung menerbitkan cookie JWT admin berlaku 7 hari tanpa login.
- **IDOR pada Preferensi Dosen** (`controllers/apiController.js:726-793`):
  `POST /api/constraints/preferensi` dan `DELETE /api/constraints/preferensi/:id` mengizinkan role `dosen`, tetapi `simpanPreferensiDosen` tidak memverifikasi apakah `dosenId`/`dosenNama`/`id` milik `req.user.refId`. Pada `deletePreferensiDosen` (baris 788–793), `db.ConstraintSoft.destroy({ where: { id } })` dijalankan langsung tanpa pengecekan kepemilikan sehingga satu dosen dapat menimpa atau menghapus preferensi dosen lain.

#### CR-02 — [Tinggi · Keamanan] Reflected DOM-Based XSS pada Toast Notification
- Pada `public/js/app.js:243-250`, `checkUrlFlashMessage()` membaca query URL `?msg=` atau `?pesan=` lalu meneruskannya ke `JadwalinUI.toast.show(decodeURIComponent(msg), type)`.
- Pada `public/js/app.js:97-103`, `toast.show()` menyisipkan `${message}` langsung ke `toast.innerHTML` tanpa escaping HTML.
- Karena header CSP di `app.js:24` masih mengandung `script-src ... 'unsafe-inline'`, tautan berbahaya seperti `/?msg=<img src=x onerror=alert(document.domain)>` akan mengeksekusi JavaScript di browser korban.

#### CR-03 — [Tinggi · Kualitas Kode & Arsitektur] Shadowed Routes, Duplikasi Fungsi, & Dead File
- **Shadowed Routes** (`routes/api.js:18-52`):
  Sub-router `routes/api/jadwal.js` dan `routes/api/constraints.js` di-mount pada baris 50–51, namun endpoint yang sama (`GET /jadwal`, `POST /jadwal/revisi`, `POST /jadwal/publish`, `GET /constraints`, `POST /constraints/hard`, `POST /constraints/preferensi`) sudah didefinisikan lebih dulu di baris 18, 26, 30–31, dan 43–44 ke `apiController.js`. Akibatnya, `jadwalController.js` (599 baris) dan `constraintController.js` (189 baris) tidak pernah terpanggil — padahal keduanya sudah memiliki IDOR guard, transaksi DB, dan deteksi konflik berbasis DB.
- **Duplikasi `exports.backupPostgres`** (`controllers/apiController.js:971-1047` dan `1384-1459`):
  Definisi pertama otomatis tertimpa definisi kedua. Selain itu, dump membaca dari in-memory model dan menginterpolasi string SQL tanpa escaping penuh pada semua kolom string.
- **God Controller & Dead File**:
  `controllers/apiController.js` menampung 1.459 baris lintas domain, sementara `controllers/homeController.js` (43 baris) sudah tidak di-import di mana pun.

#### CR-04 — [Tinggi · Error Handling] Endpoint Tanpa `try/catch`, Validasi `:id`, Null Dereference, & Empty Catch
- Handler `deleteMatkul` (`apiController.js:628-633`), `deleteRuangan` (`656-661`), `deleteMahasiswa` (`693-698`), `deletePeriode` (`716-721`), dan `deletePreferensiDosen` (`788-793`) langsung menjalankan `Number(req.params.id)` dan `destroy()` tanpa validasi integer positif maupun `try/catch`. Input non-numerik atau pelanggaran *foreign key* dapat memicu HTTP 500.
- Pada `simpanPreferensiDosen` (`apiController.js:740-746`), jika tabel `dosens` kosong, `targetDosen` bernilai `null` dan akses `targetDosen.id` memicu `TypeError`.
- Sejumlah blok `catch` mengembalikan `err.message` mentah dari database ke client, sementara baris `698` (`updatePeriode`) dan `1354` (`chatAssistant`) menggunakan `catch (_) {}` kosong tanpa logging.

#### CR-05 — [Sedang-Tinggi · Efisiensi] Over-Fetching, N+1 Query, & Sync Disk I/O
- `getBaseData()` (`controllers/baseDataHelper.js:49-77, 251`) selalu menarik 9 tabel penuh (`Dosen`, `Ruangan`, `MataKuliah`, `Mahasiswa`, `PeriodeJadwal`, `JadwalSesi` + 3 JOIN, `Notifikasi`, `ConstraintHard`, `ConstraintSoft`) dan menjalankan validasi konflik O(N^2) di setiap render halaman. Pada `publicController.js:9-13`, data seluruh `Mahasiswa` tetap di-query lalu dibuang (`mahasiswaList: []`) untuk pengunjung tamu.
- `updatePeriode` (`controllers/apiController.js:702-709`) melakukan `await m.update(...)` satu per satu di dalam loop `for` (pola **N+1 Query**) tanpa transaksi.
- Getter `geminiApiKey` dan `geminiModel` (`config/index.js:13-23`) memanggil `dotenv.config({ override: true })` secara sinkron setiap kali properti diakses.

#### CR-06 — [Sedang · Konsistensi Data] Ketidaksinkronan Dual-Source (PostgreSQL vs Memori)
- Endpoint `GET /api/jadwal` (`apiController.js:166-179`), `GET /api/master` (`475-486`), dan `GET /api/constraints` (`720-724`) masih membaca dari in-memory model, sementara mutasi `PUT`/`DELETE` untuk matkul, ruangan, mahasiswa, dan periode hanya memperbarui PostgreSQL.

---

## 4. Rekomendasi Refactoring Sesi 1 & Alasannya

Fokus **Sesi 1** adalah *correctness & security* — menambal celah keamanan kritikal, mencegah crash error handling, dan menghapus duplikasi kode dengan risiko regresi rendah:

1. **Perketat Keamanan Autentikasi & Otorisasi (CR-01)**:
   - Hapus fallback `JWT_SECRET` hardcoded pada production (*fail-fast* saat startup bila kosong) dan batasi dev role mock hanya saat flag eksplisit `ALLOW_DEV_ROLE_SWITCH=true`.
   - Tambahkan ownership check `req.user.refId` pada `simpanPreferensiDosen` dan `deletePreferensiDosen` (kembalikan `403 Forbidden` bila tidak sesuai).
   - **Alasan**: Menutup celah eskalasi hak akses ke `admin` dan IDOR antar dosen.
2. **Tutup Celah Reflected DOM-Based XSS di Toast (CR-02)**:
   - Ganti penyisipan `${message}` ke `toast.innerHTML` menjadi elemen dengan `textContent` serta whitelist tipe toast (`success`, `error`, `warning`, `info`).
   - **Alasan**: Mencegah eksekusi JavaScript berbahaya dari parameter URL `?msg=`/`?pesan=`.
3. **Standarisasi Error Handling & Validasi Parameter `:id` (CR-04)**:
   - Buat helper `parsePositiveIntId(raw)` yang mengembalikan `400 Bad Request` bila tidak valid.
   - Bungkus seluruh handler `DELETE` dengan `try/catch` yang memetakan error *foreign key* Sequelize ke `409 Conflict` tanpa membocorkan `err.message` mentah dari PostgreSQL.
   - Tambahkan guard `if (!targetDosen)` sebelum membaca `targetDosen.id` dan tambahkan `console.warn` pada blok `catch` kosong.
   - **Alasan**: Mencegah HTTP 500 tak terduga dan kebocoran detail skema database.
4. **Hapus Duplikasi `backupPostgres` & Konsolidasikan Route Modular (CR-03)**:
   - Hapus definisi duplikat `exports.backupPostgres` di `apiController.js` dan perbaiki escaping SQL untuk semua kolom string.
   - Hilangkan tumpang tindih route antara `routes/api.js` dengan `routes/api/jadwal.js` & `routes/api/constraints.js`, serta hapus `controllers/homeController.js`.
   - **Alasan**: Menghilangkan *dead code* (~800 baris) dan mencegah developer mengubah controller yang tidak pernah dieksekusi.

---

## 5. Rencana Refactoring Sesi 2 (Perbaikan Tambahan)

Setelah Sesi 1 selesai, **target terbaik untuk Refactoring Sesi 2** adalah **Dekomposisi God Controller (`apiController.js`) + Optimasi Efisiensi Data (`baseDataHelper.js`, N+1 Query, & Konsistensi DB)**.

### Alasan Pemilihan
- **Terpisah jelas dari Sesi 1**: Sesi 1 fokus pada *security & correctness*, sedangkan Sesi 2 fokus pada *maintainability & performance*.
- **Dampak terukur**: Mudah dibandingkan secara kuantitatif dalam laporan sebelum vs sesudah.

### Ruang Lingkup Sesi 2
1. **Dekomposisi `controllers/apiController.js` (1.459 baris)** menjadi controller modular berbasis domain: `masterDataController.js`, `prakrsController.js`, `aiChatController.js`, `backupController.js`, serta memanfaatkan penuh `jadwalController.js` dan `constraintController.js`.
2. **Optimasi `controllers/baseDataHelper.js` (CR-05)**: Tambahkan opsi *selective loading* (misal `{ includeMahasiswa: false, includeJadwal: false }`) agar halaman ringan seperti `/info`, `/admin/profil`, dan `/admin/settings` tidak menjalankan 9 query penuh + validasi konflik O(N^2).
3. **Hilangkan N+1 Query & Sync Disk I/O (CR-05)**: Ubah loop `await m.update(...)` pada `updatePeriode` menjadi pembaruan bulk dalam satu transaksi, dan hapus `dotenv.config({ override: true })` di getter `config/index.js`.
4. **Satukan Sumber Data API (CR-06)**: Arahkan endpoint GET REST API ke PostgreSQL dengan fallback memori yang terkontrol agar selalu sinkron dengan halaman web SSR.

### Target Metrik Sebelum vs Sesudah

| Metrik | Baseline (`a7081fa`) | Target Setelah Sesi 2 |
|---|---|---|
| Ukuran file controller terbesar (`apiController.js`) | 1.459 baris | < 300 baris per modul |
| Duplikasi `backupPostgres` & dead/shadowed controllers | 2 definisi, 3 controller tak aktif | 0 duplikasi, seluruh route terhubung ke controller aktif |
| Query DB per render halaman ringan (`/info`, `/admin/profil`, `/admin/settings`) | >= 9 query `findAll()` + validasi O(N^2) | 1–3 query selektif |
| Query update mahasiswa pada `updatePeriode` | N query (loop `m.update`) | Bulk update dalam 1 transaksi |
| Test suite (`npm test`) | Perlu `npm install` terlebih dahulu | Seluruh unit & integration test lulus (hijau) |

---

## 6. Status Dokumentasi Pra-Perubahan

- Dokumen ini dibuat **sebelum** perubahan kode refactoring apa pun dilakukan.
- Tidak ada file kode sumber aplikasi yang dimodifikasi pada tahap Code Review ini.
- Pelacakan eksekusi Sesi 1 dan Sesi 2 tercatat pada GitHub Issue [#1](https://github.com/nurrizqifp/PAW-Project-Jadwalin/issues/1).

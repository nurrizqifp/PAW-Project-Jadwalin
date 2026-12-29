# Laporan End-to-End (E2E) Testing & Pengujian Ulang Pasca-Refactoring — Week 15

## Identitas Penguji
- **Nama:** Bima Eka Setiawan
- **NIM:** `20240140089`
- **Peran Kelompok:** Orang 3 — End-to-End (E2E) Testing & Regression Verification
- **Repository:** https://github.com/nurrizqifp/PAW-Project-Jadwalin
- **Branch Pengiriman:** `bims`
- **Tanggal Pengujian:** 29 Desember 2026
- **Link Video Bukti E2E Testing:** [PAW_Vidio.mp4 — Google Drive (Akses Publik, Durasi 15:44, 30.3 MB)](https://drive.google.com/file/d/1b0s4b1vV_3MCgMKsoGV5xPYPpgcI2VYs/view?usp=sharing)

---

## 1. Identifikasi Fitur Utama Aplikasi

| Kode | Peran | Fitur Utama | Rute Web & Endpoint REST API | Tabel PostgreSQL Terkait |
|---|---|---|---|---|
| **F-01** | Semua Peran | Autentikasi JWT (`HttpOnly` Cookie), Validasi Sesi, RBAC, & Logout | `/login`, `/logout`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | `users`, `dosens`, `mahasiswas` |
| **F-02** | Publik / Tamu | Portal Beranda, Filter Jadwal Publik, & Status Kesehatan Sistem (Non-PII) | `/`, `/jadwal`, `/info`, `GET /api/status`, `GET /api/jadwal` | `jadwal_sesis`, `periode_jadwals` |
| **F-03** | Admin | CRUD Data Master Akademik (Dosen, Mata Kuliah, Ruang/Lab, Mahasiswa) & Periode | `/admin/master/*`, `/admin/periode`, `GET/POST /api/master`, `PUT/DELETE /api/master/:tipe/:id` | `dosens`, `mata_kuliahs`, `ruangans`, `mahasiswas`, `periode_jadwals`, `notifikasis` |
| **F-04** | Admin | Pengaturan Constraints, AI Generator Solver, Revisi Slot, Publikasi, & Export CSV | `/admin/constraints/*`, `/admin/generate`, `/admin/jadwal`, `POST /api/constraints/hard`, `POST /api/generate`, `POST /api/jadwal/revisi`, `POST /api/jadwal/publish` | `constraint_hards`, `constraint_softs`, `jadwal_sesis`, `jadwal_dosens`, `periode_jadwals`, `notifikasis` |
| **F-05** | Dosen | Jadwal Mengajar Pribadi, Export CSV, Preferensi Hari/Jam Mengajar, & Notifikasi | `/dosen/dashboard`, `/dosen/jadwal`, `/dosen/preferensi`, `/dosen/notifikasi`, `POST/DELETE /api/constraints/preferensi` | `constraint_softs`, `notifikasis` |
| **F-06** | Mahasiswa | Perencanaan Pra-KRS Interaktif, Deteksi Bentrok, Notifikasi, & Asisten AI Pra-KRS | `/mahasiswa/dashboard`, `/mahasiswa/jadwal`, `/mahasiswa/prakrs`, `/mahasiswa/notifikasi`, `POST /api/jadwal/prakrs`, `POST /api/jadwal/prakrs/simpan`, `POST /api/chat` | `mahasiswa_prakrs`, `mahasiswas`, `notifikasis` |

---

## 2. Tabel Rincian 18 Skenario E2E Testing (Awal hingga Selesai)

Tabel berikut merinci langkah, hasil yang diharapkan, hasil aktual pada antarmuka & HTTP, perubahan database PostgreSQL (`jadwalin_db`), serta penanda waktu pada rekaman [PAW_Vidio.mp4](https://drive.google.com/file/d/1b0s4b1vV_3MCgMKsoGV5xPYPpgcI2VYs/view?usp=sharing) untuk seluruh 18 skenario pengujian:

| No. | Skenario | Timestamp Video | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual & Verifikasi Database PostgreSQL | Status Awal |
|---:|---|---|---|---|---|---|
| 1 | Halaman publik terbuka | `00:00 – 00:35` | Buka `/`, `/jadwal`, dan cek `GET /api/status` tanpa login | Halaman tampil `HTTP 200`, header CSP aktif, jadwal publik tampil tanpa ekspos NIM/PII mahasiswa | Halaman beranda & jadwal publik ter-render `HTTP 200 OK`; `/api/status` mengembalikan `status: "ok"` (`dataSource: "postgresql"`, 111 sesi). DB *read-only*. | **PASS** |
| 2 | Login admin membuka sesi | `00:35 – 01:05` | Masuk ke `/login`, isi kredensial Admin (`admin` / `admin123`), klik **Masuk Sekarang** *(serta uji negatif sandi salah)* | Login valid menerbitkan cookie `jwt` (`HttpOnly`) & redirect `/admin/dashboard`; sandi salah ditolak `HTTP 401` | `POST /api/auth/login` valid → `HTTP 200` + `Set-Cookie: jwt` → masuk `/admin/dashboard`. Uji kredensial salah ditolak `HTTP 401` tanpa menerbitkan sesi. | **PASS** |
| 3 | Dasbor analitik tampil | `01:05 – 01:35` | Buka `/admin/dashboard` setelah login Admin | Metrik ringkasan sesi, dosen, ruangan, mata kuliah, dan status konflik tampil sesuai data DB | Halaman `/admin/dashboard` tampil `HTTP 200` memuat statistik aktual dari PostgreSQL (`21` dosen, `12` ruangan, `111` sesi). | **PASS** |
| 4 | CRUD dosen, mata kuliah, ruang, dan laboratorium tersimpan | `01:35 – 04:58` | Buka `/admin/master/dosen`, `/matkul`, dan `/ruangan`; lakukan tambah, ubah, dan hapus data uji | Create `HTTP 201`, Update `HTTP 200`, Delete `HTTP 200`; perubahan langsung tercermin di tabel UI & PostgreSQL | Siklus tambah → edit → hapus berhasil (`HTTP 201`/`200`). Terverifikasi pada tabel `dosens` (`21 → 22` baris saat insert, kolom `beban_sks_max` berubah `12 → 16` saat update, kembali `21` baris setelah delete). | **PASS** |
| 5 | Masukan tidak valid ditolak *(Skenario Gagal)* | `05:00 – 05:58` | Di `/admin/master/mahasiswa`, klik **Tambah Mahasiswa**, isi NIM `20240140098` & Nama `Andik Al-Faruq` (mengandung `-`), klik **Simpan** | Skema Zod menolak input dengan `HTTP 400`, menampilkan toast error, dan tidak menambah baris ke DB | Muncul toast merah *"Nama mahasiswa hanya boleh huruf dan tanda baca gelar"* (`HTTP 400`). Tabel `mahasiswas` tetap utuh (`7` baris). *(Uji paritas semester genap di periode ganjil juga terverifikasi ditolak `HTTP 422`).* | **PASS** |
| 6 | Periode akademik bertambah | `06:00 – 06:52` | Di `/admin/periode`, klik **Tambah Periode Baru**, isi `2027/2028`, `Semester Genap`, batas Pra-KRS `2028-02-19`, status `Terpublikasi` | `POST /api/master` (`kategori: "periode"`) mengembalikan `HTTP 201` dan baris periode baru tampil di tabel | Periode `2027/2028` tersimpan (`HTTP 201`); tabel `periode_jadwals` bertambah (`1 → 2` data) dan pembukaan batas waktu mencatat notifikasi `PRA-KRS DIBUKA` di tabel `notifikasis`. | **PASS** |
| 7 | Aturan wajib dan preferensi dapat diatur | `06:55 – 07:22` | Buka `/admin/constraints` (Hard Constraints `HC-01`) dan `/admin/constraints/soft`, simpan parameter | `POST /api/constraints/hard` mengembalikan `HTTP 200` dan memperbarui status aturan di DB | Penyimpanan parameter `HC-01` berhasil (`HTTP 200`); daftar Soft Constraints dosen tampil sinkron dengan tabel `constraint_hards` dan `constraint_softs`. | **PASS** |
| 8 | Solver menghasilkan jadwal | `07:25 – 07:48` & `09:15 – 09:28` | Buka `/admin/generate`, pilih preset solver (Standar / Maksimal), klik **Mulai Generate Jadwal** | `POST /api/generate` mengeksekusi solver < 15 menit, mengembalikan evaluasi metrik, dan menyinkronkan jadwal ke DB | Solver selesai dalam `1.34 – 1.53 detik` (`HTTP 200`, `100%` Lab Matching, `94.2%` Kepuasan Dosen) dan menyinkronkan jadwal ke `jadwal_sesis` & `jadwal_dosens` dalam transaksi PostgreSQL. | **PASS** |
| 9 | Konflik terdeteksi *(Skenario Gagal Publikasi)* | `07:50 – 08:55` & `09:30 – 09:38` | Buka `/admin/jadwal`, periksa banner pelanggaran Hard Constraint & gunakan tombol **Saring Hanya Sesi Bentrok** | Sistem menandai kartu sesi yang bentrok (`HC-01`/`HC-02`) dengan warna merah dan menahan publikasi bila masih ada konflik | Banner merah menampilkan detail pelanggaran (`HC-01` / `HC-02` pada `Pemrograman Multiplatform Kelas A`). Percobaan `POST /api/jadwal/publish` saat masih ada konflik ditolak *Publish Guard* dengan `HTTP 422`. | **PASS** |
| 10 | Jadwal hasil revisi bebas konflik | `08:30 – 08:38` & `09:40 – 09:58` | Klik kartu sesi yang bentrok (`Pemrograman Multiplatform Kelas A`), pindahkan ruang ke `F6.202`, klik **Simpan Perubahan** | `POST /api/jadwal/revisi` memperbarui `ruangan_id` di `jadwal_sesis`, menghitung ulang konflik menjadi `0`, dan mencatat notifikasi | Muncul toast hijau *"Sesi jadwal berhasil diperbarui."* (`HTTP 200`), kolom ruang pada `jadwal_sesis` terbarui ke `F6.202`, dan status matriks berubah menjadi **ZERO CLASH (0 Pelanggaran)**. | **PASS** |
| 11 | Jadwal dipublikasikan | `10:00 – 10:18` | Pada kondisi `0 Pelanggaran`, klik **Publikasi Jadwal** lalu konfirmasi **Ya, Publikasikan** | `POST /api/jadwal/publish` mengembalikan `HTTP 200`, memperbarui status periode, dan menyebarkan notifikasi versi publikasi | Muncul toast hijau *"Jadwal perkuliahan bebas bentrok berhasil dipublikasikan."* (`HTTP 200`); `periode_jadwals.status` menjadi `"Terpublikasi"` dan log versi publikasi tercatat di `notifikasis`. | **PASS** |
| 12 | CSV dapat diunduh | `10:18 – 10:28` & `11:25 – 11:32` | Klik tombol **Export Excel** pada `/admin/jadwal` (serta **Export CSV** pada `/dosen/jadwal`) | Browser mengunduh berkas jadwal berformat `.csv` tanpa error | Berkas jadwal `.csv` berhasil terunduh pada sisi klien baik dari panel Admin maupun panel Dosen. | **PASS** |
| 13 | Login dosen membuka sesi | `11:00 – 11:18` | Setelah Logout Admin (`10:55`), login di `/login` menggunakan akun Dosen (`asroni` / `dosen123`) | Login `HTTP 200`, cookie `jwt` ber-role `dosen` terbit, dan diarahkan ke `/dosen/dashboard` | Login berhasil (`HTTP 200`), masuk ke `/dosen/dashboard` dengan identitas `Ir. Asroni, S.T., M.Eng` (`refId: 1`). | **PASS** |
| 14 | Preferensi mengajar tersimpan | `11:35 – 12:12` | Buka `/dosen/preferensi`, ubah ketersediaan hari, geser batas maksimal ke `5 Jam / Hari`, isi alasan *"Agenda penelitian bersama mahasiswa."*, klik **Simpan Preferensi** | `POST /api/constraints/preferensi` membalas `HTTP 200` dan menyimpan perubahan ke tabel `constraint_softs` & `notifikasis` | Muncul toast hijau *"Preferensi mengajar untuk Ir. Asroni, S.T., M.Eng berhasil disimpan ke database."* (`HTTP 200`). Terverifikasi tersimpan pada `constraint_softs` (`dosen_id = 1`) dan riwayat `/dosen/notifikasi`. | **PASS** |
| 15 | Login mahasiswa membuka sesi | `12:30 – 12:58` | Setelah Logout Dosen (`12:25`), login menggunakan akun Mahasiswa (`20240140089` / `mhs123`) & cek `/mahasiswa/notifikasi` *(serta uji negatif RBAC ke `/admin/dashboard`)* | Login `HTTP 200` ke `/mahasiswa/dashboard`; notifikasi `PRA-KRS DIBUKA` tampil; akses paksa ke `/admin/dashboard` ditolak `HTTP 403` | Login berhasil (`Bima Eka Setiawan`), halaman `/mahasiswa/notifikasi` menampilkan notifikasi `PRA-KRS DIBUKA` dari aksi Admin, dan akses Mahasiswa ke rute Admin terblokir `HTTP 403 Forbidden`. | **PASS** |
| 16 | Penyusunan dan penyimpanan Pra-KRS *(Temuan Ketidaksinkronan Seed Peminatan)* | `13:00 – 14:00` | Di `/mahasiswa/prakrs`, pilih 7 mata kuliah (`20 / 24 SKS`, `0 Konflik`) lalu klik **Simpan Jadwal Rencana Saya** | Rencana Pra-KRS tersimpan ke tabel `mahasiswa_prakrs` dengan `HTTP 200` | **Saat rekaman video (`13:56`):** Ditolak `HTTP 400` (`Invalid option: expected one of "SE"|"NS"`) karena baris DB lokal lama masih menyimpan `kode_peminatan = "DA"` (lihat analisis Bagian 3). **Setelah sinkronisasi seed `NS`/`SE`:** Berhasil `HTTP 200` & tersimpan di `mahasiswa_prakrs`. | **FAIL (Data Seed Lama `DA`) → PASS (Seed `NS`/`SE`)** |
| 17 | Bentrok Pra-KRS terdeteksi *(Skenario Gagal Pilih Slot)* | `13:30 – 13:50` | Pada kalender `/mahasiswa/prakrs`, pilih dua kelas berbeda pada hari dan jam kuliah yang bertabrakan | Indikator status berubah merah menandai bentrok waktu kuliah dan menolak penyimpanan sebelum bentrok diselesaikan | Kartu sesi berubah merah dengan ikon peringatan bentrok; setelah kelas yang bertabrakan dilepas, indikator kembali hijau **`Bebas Bentrok (0 Konflik)`** (`20 / 24 SKS`). | **PASS** |
| 18 | Asisten AI Pra-KRS merespons | `14:05 – 15:44` | Buka panel **Asisten Pra-KRS AI**, kirim pertanyaan rekomendasi pengambilan mata kuliah & jadwal bebas bentrok | `POST /api/chat` mengembalikan `HTTP 200` dengan saran kontekstual sesuai profil, semester, dan peminatan mahasiswa | Asisten AI terhubung dan membalas rekomendasi mata kuliah beserta rincian jadwal secara personal sesuai konteks akun `Bima Eka Setiawan` (`20240140089`). | **PASS** |

---

## 3. Investigasi Teknis Skenario 16 (`POST /api/jadwal/prakrs/simpan` HTTP 400)

Menjawab catatan verifikasi pada laporan integrasi mengenai nilai yang dikirim antarmuka `/mahasiswa/prakrs` ketika mahasiswa menyimpan Pra-KRS:

1. **Perilaku Antarmuka (`views/mahasiswa/prakrs.ejs:713-726`):**
   Dropdown `#filter-peminatan` (`Semua Peminatan` / `ALL`, `SE`, `NS`) hanya digunakan untuk memfilter kartu pada kalender (`updateUI()`). Saat tombol **Simpan Jadwal Rencana Saya** diklik, payload `POST /api/jadwal/prakrs/simpan` **selalu** mengirim konstanta profil mahasiswa dari server:
   ```js
   const targetPem = INITIAL_PEMINATAN; // diambil dari activeMahasiswa.kodePeminatan di DB
   ```
2. **Akar Masalah `HTTP 400` pada Rekaman Video:**
   Terlihat pada rekaman video menit **`05:00`** (`/admin/master/mahasiswa`), database PostgreSQL lokal saat perekaman dibuat sebelum pembaruan seeder 2-peminatan (`SE`/`NS`), sehingga kolom `mahasiswas.kode_peminatan` untuk `20240140089` masih bernilai **`"DA"`** (skema 4-peminatan lama: `PR`, `DA`, `NE`, `UX`), ditambah migrasi terbaru `20261118000013-create-mahasiswa-prakrs.js` perlu dijalankan (`npm run db:migrate`). Akibatnya, SSR merender `const INITIAL_PEMINATAN = 'DA'`, sehingga klik **Simpan** selalu mengirim `{"kodePeminatan": "DA", ...}` (terlepas dari posisi filter `Semua Peminatan`, `SE`, atau `NS`) dan ditolak oleh `simpanPrakrsSchema` (`z.enum(['SE', 'NS'])`) dengan `HTTP 400: Invalid option: expected one of "SE"|"NS"`.
3. **Hasil Verifikasi dengan Data Seed Terbaru (`20261116000004-seed-mahasiswas.js`):**
   Pada data seeder terkini di mana `20240140089` memiliki `kode_peminatan = "NS"` dan tabel `mahasiswa_prakrs` telah termigrasi:
   - Request dengan `kodePeminatan: "DA"` atau `"ALL"` → **`HTTP 400`** (`Invalid option: expected one of "SE"|"NS"`).
   - Request dengan `kodePeminatan: "NS"` (atau `"SE"`) → **`HTTP 200 OK`** (`"Rencana Pra-KRS (3 mata kuliah, Semester 5) berhasil disimpan."`) dan terverifikasi tersimpan ke tabel PostgreSQL `mahasiswa_prakrs` (`nim = "20240140089"`, `semester = 5`, `kode_peminatan = "NS"`).
   - **Rekomendasi Perbaikan Tambahan:** Normalisasikan nilai peminatan legacy di `prakrs.ejs` (`const mhsPeminatan = ['SE', 'NS'].includes(rawPem) ? rawPem : 'SE'`) atau jalankan `npm run db:reset` agar data mahasiswa lama otomatis selaras dengan enum `SE`/`NS`.

---

## 4. Hasil Pengujian Ulang Pasca-Refactoring (`origin/week15-refactoring` + PostgreSQL Aktif)

Pengujian ulang dilakukan langsung terhadap kode hasil **Refactoring Sesi 1** (`origin/week15-refactoring`, commit `360e492`) dengan database PostgreSQL `jadwalin_db` aktif:

### A. Eksekusi Automated Test Suite (`npm test`)
- **Hasil:** **`12 passed (12)` test files, `67 passed (67)` test cases** dalam `5.09 detik` (**0 regresi**).

### B. Matriks Pengujian Ulang Fungsional & Regresi Keamanan di Atas PostgreSQL Aktif

| Area Pengujian Ulang | Referensi Refactoring | Skenario & Payload Uji Ulang | Hasil Aktual pada `360e492` + PostgreSQL `jadwalin_db` | Status |
|---|---|---|---|---|
| **Login Multi-Role & Blokir Bypass Role** | `CR-01` (`middlewares/auth.js`: `resolveJwtSecret`, `ALLOW_DEV_ROLE_SWITCH`) | 1. Login `rina` (`admin`), `asroni` (`dosen`), `20240140089` (`mahasiswa`)<br>2. Akses `GET /api/master?asRole=admin` tanpa token & tanpa flag env | Ketiga login resmi berhasil **`HTTP 200`** dengan cookie `jwt`; percobaan bypass `?asRole=admin` ditolak **`HTTP 401`** (celah bypass tertutup, login normal tidak terganggu). | **PASS (0 Regresi)** |
| **Preferensi Dosen & Proteksi Anti-IDOR** | `CR-01` & `CR-04` (`apiController.js`: `resolveTargetDosenForPreference` & guard `DELETE`) | 1. Login `asroni` (`refId: 1`) → simpan preferensi sendiri (`dosenId: 1`)<br>2. Login `asroni` → kirim `POST /api/constraints/preferensi` untuk `dosenId: 2` (`Dr. Dwijoko`) | Preferensi milik sendiri tersimpan **`HTTP 200`** ke `constraint_softs` (*"Preferensi mengajar untuk Ir. Asroni, S.T., M.Eng berhasil disimpan ke database."*). Percobaan ubah preferensi dosen lain ditolak **`HTTP 403`** (*"Dosen hanya dapat mengubah preferensi miliknya sendiri."*). | **PASS (0 Regresi)** |
| **Notifikasi Toast UI & Pencegahan XSS** | `CR-02` (`public/js/app.js`: `textContent` & whitelist `STYLES`) | Pemicuan toast sukses/error pada form serta parameter URL `/?msg=<img src=x onerror=alert(1)>` | Komponen toast merender pesan teks secara normal menggunakan `textContent` tanpa mengeksekusi injeksi HTML/JavaScript. | **PASS (0 Regresi)** |
| **CRUD Data Master & Validasi `:id` / Error DB** | `CR-03` & `CR-04` (`parsePositiveIntId`, `createDeleteHandler`, `handleDbError`) | 1. Siklus Create/Update/Delete Dosen valid di PostgreSQL<br>2. Request `DELETE /api/master/matkul/abc` (ID non-numerik)<br>3. Pelanggaran FK database | CRUD valid tetap berjalan **`HTTP 201`/`200`** dan sinkron di tabel `dosens`. ID non-numerik ditolak rapi **`HTTP 400`** (*"Parameter ID tidak valid."*, tidak lagi memicu `NaN`/500), dan error FK dipetakan ke **`HTTP 409`** tanpa membocorkan detail SQL mentah. | **PASS (0 Regresi)** |
| **Alur Penjadwalan, Publikasi, Backup SQL, & Pra-KRS** | `CR-03` (`routes/api.js` & deduplikasi `backupPostgres`) + Skenario 1–18 | Uji ulang `GET /api/status`, `GET /api/jadwal`, `POST /api/generate`, `POST /api/jadwal/revisi`, `POST /api/jadwal/publish`, `GET /api/admin/backup-postgres`, dan `POST /api/jadwal/prakrs/simpan` (`kodePeminatan: "NS"`) | Seluruh 18 skenario utama berjalan normal tanpa fitur yang rusak; publikasi jadwal bebas bentrok berhasil **`HTTP 200`**; backup SQL terunduh dengan string ter-escape; simpan Pra-KRS `20240140089` (`NS`) berhasil **`HTTP 200`** dan tersimpan di tabel `mahasiswa_prakrs`. | **PASS (0 Regresi)** |

---

## 5. Kesimpulan

1. Seluruh **18 skenario End-to-End Testing** aplikasi **Jadwalin** lintas peran (**Publik, Admin Akademik, Dosen, dan Mahasiswa**) telah diuji dari awal hingga selesai mencakup skenario berhasil, skenario gagal (validasi input Zod, autentikasi, RBAC, deteksi bentrok, dan *Publish Guard*), serta didokumentasikan melalui video rekaman layar [PAW_Vidio.mp4](https://drive.google.com/file/d/1b0s4b1vV_3MCgMKsoGV5xPYPpgcI2VYs/view?usp=sharing).
2. Penyebab `HTTP 400` pada penyimpanan Pra-KRS di rekaman awal telah terkonfirmasi berasal dari data peminatan lama (`INITIAL_PEMINATAN = "DA"`) pada baris database lokal pra-reset; dengan data seeder terbaru (`SE`/`NS`) dan migrasi `mahasiswa_prakrs` aktif, penyimpanan Pra-KRS berhasil (`HTTP 200`) dan terverifikasi masuk ke PostgreSQL.
3. **Pengujian ulang pasca-refactoring** pada `origin/week15-refactoring` (`360e492`) dengan PostgreSQL `jadwalin_db` aktif membuktikan seluruh perbaikan keamanan dan struktur kode (`CR-01` s/d `CR-04`) berjalan efektif dengan **`67/67` automated tests lulus** dan **0 regresi** pada fitur eksisting.

# Jadwalin — AI Powered Smart Course Scheduling

Aplikasi web penjadwalan kuliah cerdas berbasis Express.js (Arsitektur MVC), EJS Template Engine, dan Tailwind CSS untuk Program Studi Teknologi Informasi (TI) Fakultas Teknik, Universitas Muhammadiyah Yogyakarta (UMY).

---

## Dokumentasi praktikum

- [Week 15 — audit dan integrasi](tugas/week15-tugas.md)
- [Week 14 — Telegram](tugas/week14-tugas.md) · [Week 13 — solver](tugas/week13-tugas.md) · [Week 12 — keamanan](tugas/week12-tugas.md)
- [Laporan Pengujian Week 11 (Unit, Integration & Coverage)](./tugas/week11-tugas.md)

---

## Informasi

Pesan commit sebelumnya seharusnya berformat Week7

---

## Ringkasan Sistem (Berdasarkan PRD)

Angka berikut merupakan sasaran PRD. Pencapaiannya belum diukur dalam audit Week 15.

Penyusunan jadwal kuliah manual di prodi TI (21 dosen resmi, 57 mata kuliah kurikulum Sem 1–8 + 20 mata kuliah pilihan peminatan, 12 ruangan F4 & F6, dan 111 sesi pertemuan) memakan waktu 5–7 hari kerja dan rawan bentrok dosen/ruangan. Sistem **Jadwalin** dirancang secara khusus untuk:
1. **Memangkas waktu penyusunan**: Dari 5–7 hari menjadi **kurang dari 15 menit** (Metrik M-01).
2. **Nol Bentrok**: 0 bentrok dosen dan ruangan pada jadwal final (Metrik M-02).
3. **100% Lab Matching**: Seluruh mata kuliah praktikum ditempatkan pada laboratorium yang sesuai (Metrik M-03).
4. **Kepuasan Dosen**: Minimal 85% preferensi waktu mengajar dosen terakomodasi (Metrik M-04).

---

## Struktur Folder & Arsitektur MVC

| Lokasi | Tanggung jawab |
|---|---|
| [app.js](app.js), [config](config/) | Inisialisasi Express dan PostgreSQL |
| [routes](routes/), [controllers](controllers/) | Rute web dan API, validasi Zod serta respons |
| [middlewares](middlewares/), [utils](utils/) | Autentikasi, hak akses, pencatatan dan sanitasi |
| [models](models/), [migrations](migrations/), [seeders](seeders/) | Model Sequelize, data dalam memori, skema dan data awal |
| [services](services/), [bot](bot/) | Solver, ringkasan jadwal, notifikasi dan Telegram |
| [views](views/), [public](public/) | Halaman EJS, komponen dan aset klien |
| [tests](tests/), [logs](logs/) | Pengujian dan log lokal |
| [docs](docs/), [uml](uml/), [tugas](tugas/) | Desain, diagram dan laporan |

## Fitur dan hak akses

Menurut [rute web](routes/web.js) dan [API](routes/api.js), admin mengelola data master, periode, batasan, pembuatan, revisi dan publikasi jadwal. Dosen dapat melihat jadwal dan mengelola preferensi. Mahasiswa dapat menyusun serta menyimpan Pra-KRS. Admin juga dapat memakai API preferensi dan Pra-KRS. Lihat batasan keamanan dalam [audit Week 15](tugas/week15-tugas.md).

### Persona dan sasaran desain PRD

1. **Mahasiswa (Ahmad Fauzi)**
   - Akses jadwal kuliah real-time dengan countdown sesi aktif (`08:50 - 11:30 | 00:42:15 left`) dan tampilan penuh (`Jadwal Lengkap`).
   - Jadwal lengkap semester bebas bentrok dengan filter hari dan banner notifikasi perubahan jadwal (US-07, US-08).
   - Landing modal (`Login`, `Coba demo` tutorial read-only, `Register`) serta 4-Step Onboarding Pra-KRS (validasi integer semester 1–12 tanpa dropdown, Year Picker angkatan, input Nama huruf besar + builder NIM `[angkatan]0140[3NIM]`, dan Grid View Mata Kuliah per kategori dengan AI Mapping & tombol `Minta Variasi Lain`).

2. **Staf Administrasi Akademik (Rina Wulandari)**
   - Panel CRUD Data Master: kelola, tambah, edit, dan hapus 21 Dosen Resmi, 57 Mata Kuliah Kurikulum (Sem 1–8) + 20 MK Pilihan (`PR`, `DA`, `NE`, `UX`), dan 12 Ruangan (Gedung F4 & F6) dengan pencarian dan validasi (US-01).
   - Pengaturan Hard Constraints (0 bentrok, 100% lab matching) dan Soft Constraints (preferensi dosen) (US-02).
   - Generator jadwal otomatis AI 1-klik (&lt; 15 menit), deteksi laporan konflik beserta saran perbaikan (US-03), serta preview multi-filter & publikasi jadwal (US-04).

3. **Dosen (Ir. Asroni, S.T., M.Eng)**
   - Jadwal mengajar pribadi per semester & notifikasi perubahan jadwal (US-06).
   - Form preferensi waktu mengajar dan hari riset (misal: hari Jumat bebas mengajar untuk penelitian) yang tersinkronisasi ke panel Staf Akademik (US-05).

---

## Uji Coba Fitur CRUD Data Master Dosen (Praktikum Pekan 8)

Sebagai pemenuhan capaian praktikum Pekan 8 untuk implementasi fitur **CRUD (Create, Read, Update, Delete)** penuh yang terintegrasi antara frontend (Single Page App) dan backend (Express.js REST API + Model), berikut dokumentasi tangkapan layar pengujian pada tabel **Dosen Resmi TI UMY**:

### 1. Create — Penambahan Data Dosen Baru
Formulir modal penambahan data master dosen dengan validasi schema Zod pada backend (`POST /api/master`). Data baru langsung ter-render di baris tabel secara dinamis tanpa perlu me-reload halaman.

![Uji Coba Create Dosen](docs/images/create%20dosen.png)

### 2. Update — Pengubahan Data Dosen
Tombol **Edit** pada setiap baris dosen membuka modal dengan field terisi otomatis. Perubahan data dikirim melalui method `PUT /api/master/dosen/:id` dan atribut baris tabel langsung diperbarui secara instan.

![Uji Coba Edit Dosen](docs/images/edit%20dosen.png)

### 3. Delete — Penghapusan Data Dosen
Tombol **Hapus** pada baris dosen memicu dialog konfirmasi interaktif. Setelah dikonfirmasi, sistem mengirim request `DELETE /api/master/dosen/:id`, menghapus elemen dari DOM, serta menata ulang nomor urut dan counter total dosen secara dinamis.

![Uji Coba Delete Dosen](docs/images/delete%20dosen.png)

---

## Cara menjalankan aplikasi

Siapkan Node.js 22.12 atau lebih baru pada seri 22, npm dan PostgreSQL aktif. Jalankan dari direktori proyek di PowerShell.

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Isi `.env` berdasarkan [.env.example](.env.example) dan simpan rahasia secara lokal.

| Variabel | Pengaturan |
|---|---|
| `NODE_ENV`, `PORT`, `APP_URL`, `APP_NAME`, `APP_VERSION` | Gunakan `development` untuk pengembangan dan sesuaikan URL dengan port |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Akses PostgreSQL sesuai [konfigurasi Sequelize](config/config.js) |
| `JWT_SECRET` | Rahasia unik untuk token masuk |
| `LOG_DIR`, `LOG_FILE` | Lokasi log yang dapat ditulis |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Integrasi Gemini |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Bot dan tujuan notifikasi |

Untuk basis data lokal baru, gunakan akun dengan izin pembuatan dan migrasi. Lewati langkah pertama jika basis data sudah ada. Jalankan seeder hanya bila memerlukan data awal.

```powershell
npm run db:create
npm run db:migrate
npm run db:seed
npm run dev
```

`npm run db:setup` menggabungkan ketiga langkah basis data. `npm start` menjalankan `node app.js` tanpa pemantauan perubahan. Buka [localhost](http://localhost:3000) jika memakai port bawaan.

## Endpoint utama

Verifikasi mengikuti urutan pemasangan [router](routes/index.js), [API](routes/api.js) dan [autentikasi](routes/api/auth.js). Beberapa pembacaan API memakai data dalam memori sehingga dapat berbeda dari halaman berbasis PostgreSQL.

| Metode | Jalur | Fungsi dan akses |
|---|---|---|
| GET | `/`, `/jadwal`, `/info` | Halaman publik |
| GET | `/api/status`, `/api/jadwal` | Status dan jadwal publik |
| POST | `/api/auth/login` | Masuk |
| GET | `/api/auth/me`, `/api/notifikasi` | Profil dan notifikasi pengguna terautentikasi |
| POST | `/api/chat` | Asisten bagi pengguna terautentikasi |
| POST | `/api/jadwal/prakrs`, `/api/jadwal/prakrs/simpan` | Rekomendasi dan penyimpanan bagi mahasiswa atau admin |
| POST | `/api/constraints/preferensi` | Simpan preferensi oleh dosen atau admin |
| DELETE | `/api/constraints/preferensi/:id` | Hapus preferensi oleh dosen atau admin |
| GET, POST | `/api/master` | Baca dan tambah data oleh admin |
| PUT, DELETE | `/api/master/dosen/:id` | Ubah atau hapus oleh admin. Pola sama untuk `matkul`, `ruangan`, `mahasiswa` dan `periode` |
| GET | `/api/constraints` | Baca aturan oleh admin |
| POST | `/api/constraints/hard`, `/api/generate` | Atur batasan wajib dan buat jadwal oleh admin |
| POST | `/api/jadwal/revisi`, `/api/jadwal/publish` | Revisi dan publikasi oleh admin |

## Pengujian dan hasil Week 15

[package.json](package.json) menyediakan `npm test` untuk seluruh suite Vitest, `npm run test:unit`, `npm run test:integration` dan `npm run test:coverage`. Pengujian integrasi menggunakan Supertest.

Resya menyusun [laporan lengkap](tugas/week15-tugas.md) untuk Dokumentasi dan Integrasi. Sebelum integrasi, pengujian terpisah pada `week15-dokumentasi`, refactoring sesi 1 Iqi, dan monitoring Nana masing-masing menghasilkan 58/58, 67/67, dan 62/62 kasus lulus. Setelah seluruh progres Week 15 digabungkan ke branch `main` (termasuk `week15-code-review`, `week15-refactoring`, monitoring `cc22b44`, load testing `6671aef`, dan `week15-dokumentasi`), pengujian gabungan **`npm test`** lulus **15/15 berkas (80/80 kasus)** tanpa regresi.

Haidar mendokumentasikan enam temuan dalam tinjauan kode ([tugas/week15-code-review.md](tugas/week15-code-review.md)). Implementasi refactoring sesi 2 masih memerlukan bukti. Bims menyerahkan video E2E dan melaporkan HTTP 400 saat menyimpan Pra-KRS dengan pilihan `Semua Peminatan`. Hasil pengujian ulang melalui antarmuka belum terverifikasi.

[Fadil melaporkan](docs/week15-load-testing.md) seluruh 1.800 permintaan uji beban mendapat HTTP 200 tanpa timeout. PostgreSQL tidak aktif sehingga hasil untuk `/` dan `/api/status` menggambarkan mode `memory-fallback`. Saat konkurensi naik dari 10 ke 50, median latensi `/` meningkat dari 175,46 menjadi 832,82 ms. Kode dan laporan (`6671aef`) kini sudah terintegrasi ke `main` dan skrip uji beban/analisis log lolos dalam rangkaian 80/80 kasus.

## Performance Monitoring & Request Logging

[Logger](middlewares/logger.js) dipasang setelah aset statis dan dilengkapi JSDoc. Ketika respons selesai, logger mencatat waktu WIB, `Request ID`, metode, URL, status HTTP, durasi dalam milidetik, dan alamat IP ke `logs/logger.md` secara bawaan. Aset yang sudah dilayani lebih awal dapat melewati logger.

**Integrasi & arsip bukti Nana.** Middleware `X-Request-Id` ([middlewares/requestId.js](middlewares/requestId.js)), endpoint `GET /health`, dan `GET /ready` ([routes/index.js](routes/index.js)) dari commit `cc22b44` kini sudah terintegrasi di branch `main` dan lolos `npm test` gabungan. Label “Berhasil” pada sembilan butir berikut mengacu pada hasil yang dilaporkan Nana (uji ulang terpisah pada arsip tersebut menghasilkan `200` untuk kesehatan layanan dan `503` untuk kesiapan karena PostgreSQL tidak terhubung).

1. Pembuatan `X-Request-Id` otomatis — Berhasil
   <img width="1213" height="567" alt="image" src="https://github.com/user-attachments/assets/b5c9b689-8c22-4e37-b8e9-b19d0d3f8934" />

2. Pemeriksaan `GET /health` — Berhasil
   <img width="1280" height="799" alt="image" src="https://github.com/user-attachments/assets/fc66cc81-8472-4f82-9b7e-1f41fad92e8f" />

3. Pemeriksaan `GET /ready` dengan PostgreSQL aktif — Berhasil
   <img width="1280" height="795" alt="image" src="https://github.com/user-attachments/assets/8d9335a1-7686-43be-a99e-48734aab1be7" />

4. Pencatatan permintaan — Berhasil
   <img width="1280" height="1103" alt="image" src="https://github.com/user-attachments/assets/0bffece2-7f97-4a6e-8d29-cefe3251658e" />
   <img width="1280" height="1103" alt="image" src="https://github.com/user-attachments/assets/628fac02-6042-41af-8aa1-0ebab7a681d0" />
   <img width="1280" height="1106" alt="image" src="https://github.com/user-attachments/assets/5326c164-e83b-4191-9e9d-e4a15b1966fe" />
   <img width="1280" height="1110" alt="image" src="https://github.com/user-attachments/assets/266f9eb6-fb7a-4739-b8c3-8441fae68fe8" />

5. Pencatatan status HTTP — Berhasil
   <img width="1280" height="503" alt="image" src="https://github.com/user-attachments/assets/c6236232-2733-4fd5-b0f1-7848d3c3470a" />
   <img width="1280" height="508" alt="image" src="https://github.com/user-attachments/assets/ca57cbf1-fbeb-4836-8191-9bf595771adf" />

6. Pencatatan durasi permintaan di `logs/logger.md` — Berhasil
   <img width="636" height="302" alt="image" src="https://github.com/user-attachments/assets/3e3c41f7-c287-4b40-9e5f-0c15f8b15ae7" />

7. Permintaan ke endpoint API normal — Berhasil
   <img width="1280" height="632" alt="image" src="https://github.com/user-attachments/assets/43a393b6-94a7-45b9-9e3f-ec9b00252f46" />

8. Penanganan HTTP 404 — Berhasil
   <img width="1280" height="799" alt="image" src="https://github.com/user-attachments/assets/41fbfb4b-6d6d-42fb-9808-1debd7aa6a63" />

9. Pengujian otomatis dengan Vitest — Berhasil
   <img width="1280" height="797" alt="image" src="https://github.com/user-attachments/assets/fc418784-d079-48b3-9841-7ef256180e12" />
   <img width="1280" height="796" alt="image" src="https://github.com/user-attachments/assets/8ee775e8-ceab-4782-b3b4-d61c9bd782d3" />

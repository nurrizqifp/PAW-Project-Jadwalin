# Integrasi Telegram Bot — Week 14

## Identitas

- **Nama:** [isi nama]
- **NIM:** [isi NIM]
- **Kelas:** [isi kelas]
- **Repository:** https://github.com/nurrizqifp/PAW-Project-Jadwalin
- **Tanggal:** 22 Desember 2026
- **Library Telegram:** `node-telegram-bot-api` v2.5.0 (mode Long Polling)

---

## Ringkasan Arsitektur & Prinsip DRY

Integrasi Telegram Bot pada **Jadwalin** dibangun langsung di atas aplikasi web sebelumnya (bukan project baru) dengan memisahkan tanggung jawab secara modular sesuai konsep dari repository referensi `PAW-ANTARA-WEEK13`:

| File | Tanggung Jawab |
|---|---|
| `config/telegram.js` | Singleton lazy `new Bot(token)` (`node-telegram-bot-api` v2.5.0), deteksi nilai placeholder, serta penjaga tunggal Long Polling (`bot.isRunning()`). |
| `services/telegramService.js` | Otorisasi admin (`isAdminChat`), pengirim pesan fail-safe (`sendAdminMessage`), dan 4 formatter notifikasi bisnis (`notifyPreferensiDosen`, `notifyPrakrsSaved`, `notifyRevisiJadwal`, `notifyPublikasiJadwal`). |
| `services/jadwalSummaryService.js` | **Service bersama (DRY)** untuk mengambil ringkasan status jadwal, data master, preferensi dosen, dan daftar konflik dari `getBaseData()` (PostgreSQL dengan fallback memori) plus formatter teks bot. |
| `bot/bot.js` | Registrasi seluruh command handler (`registerHandlers`), batas error handler (`bot.catch`), serta lifecycle `startBot()` dan `stopBot()`. |
| `bot/handlers/start.handler.js` | Handler perintah `/start` (panduan admin dan penolakan sopan non-admin). |
| `bot/handlers/status.handler.js` | Handler perintah `/status` (khusus admin). |
| `bot/handlers/preferensi.handler.js` | Handler perintah `/preferensi` (khusus admin). |
| `bot/handlers/konflik.handler.js` | Handler perintah `/konflik` (khusus admin). |
| `controllers/apiController.js` | Memicu notifikasi Telegram setelah aksi sukses dan memakai ulang `jadwalSummaryService.getSystemSummary()` pada `GET /api/status`. |
| `controllers/jadwalController.js` | Memicu notifikasi Telegram setelah transaksi revisi dan publikasi jadwal berhasil (controller modular). |
| `controllers/constraintController.js` | Memicu notifikasi Telegram setelah transaksi simpan preferensi dosen berhasil (controller modular). |
| `app.js` | Menjalankan `startBot()` **hanya** di dalam `if (require.main === module)` beserta graceful shutdown (`SIGINT`/`SIGTERM`). |

### Penerapan Prinsip DRY

- `jadwalSummaryService.getSystemSummary()` dipakai bersama oleh endpoint REST API **`GET /api/status`** dan perintah Telegram **`/status`**, **`/preferensi`**, serta **`/konflik`** — sehingga query dan agregasi status jadwal cukup ditulis satu kali.
- `telegramService.sendAdminMessage()` menjadi satu pintu pengiriman notifikasi fail-safe untuk seluruh proses bisnis di `apiController.js`, `jadwalController.js`, dan `constraintController.js`.

### Mekanisme Long Polling

- Bot menggunakan Long Polling (`bot.startPolling(...)`) sehingga dapat berjalan langsung di `localhost` tanpa domain publik maupun HTTPS webhook.
- Hanya satu proses polling aktif untuk satu bot token berkat pengecekan `bot.isRunning()` di `config/telegram.js` dan pemanggilan `stopBot()` saat `SIGINT`/`SIGTERM`.
- Polling tidak pernah dijalankan saat `app.js` di-import oleh Vitest karena berada di dalam `if (require.main === module)`.

---

## 1. Pembuatan Bot Telegram

Langkah pembuatan bot yang dilakukan melalui layanan resmi Telegram:

1. Membuka **`@BotFather`** di Telegram dan mengirim perintah `/newbot`.
2. Menentukan nama tampilan bot dan username unik yang berakhiran `bot`.
3. Menyimpan HTTP API Token yang diberikan BotFather ke file `.env` lokal (tidak diunggah ke GitHub).
4. Membuka bot yang telah dibuat, menekan **Start**, dan mengirim pesan awal agar percakapan dikenali oleh Telegram.
5. Mendapatkan `TELEGRAM_CHAT_ID` admin melalui `@userinfobot` atau endpoint `getUpdates` Telegram Bot API.

> **Catatan keamanan:** Pastikan bagian **HTTP API Token** pada screenshot BotFather sudah disensor/blur sebelum di-commit.

![Pembuatan Bot melalui BotFather](./week14-botfather.jpeg)

---

## 2. Konfigurasi Environment

Kredensial bot disimpan sepenuhnya di file `.env` lokal (sudah terdaftar di `.gitignore`) dan template kosongnya didokumentasikan pada `.env.example`:

```env
# Telegram Bot Configuration (Week 14)
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

- **`TELEGRAM_BOT_TOKEN`**: token rahasia dari `@BotFather` untuk autentikasi bot ke Telegram Bot API.
- **`TELEGRAM_CHAT_ID`**: Chat ID akun Telegram Admin Akademik sebagai satu-satunya penerima notifikasi otomatis dan pengguna yang diizinkan menjalankan perintah administratif.
- **Validasi placeholder**: `config/telegram.js` mengenali nilai kosong atau awalan placeholder (`your_`, `isi_`, `isi-`, `example`, `placeholder`, `xxx`) sehingga bot tidak akan crash jika env belum diisi.
- **Isolasi pengujian**: `tests/setup/test-setup.js` menetapkan placeholder Telegram dan `config/index.js` tidak menjalankan `dotenv.config({ override: true })` saat `NODE_ENV=test`, sehingga `npm test` tidak pernah mengirim pesan nyata memakai `.env` lokal.

---

## 3. Notifikasi Proses Bisnis (Web → Telegram Admin)

Notifikasi Telegram dikirim **hanya setelah** proses bisnis pada backend berhasil disimpan/dikonfirmasi:

| Proses Bisnis | Endpoint | Fungsi Service | Informasi Utama Notifikasi |
|---|---|---|---|
| Preferensi Dosen | `POST /api/constraints/preferensi` | `notifyPreferensiDosen` | Nama & inisial dosen, hari bebas mengajar, preferensi waktu, alasan, status, waktu WIB |
| Simpan Rencana Pra-KRS | `POST /api/jadwal/prakrs/simpan` | `notifyPrakrsSaved` | Nama & NIM mahasiswa, semester, peminatan, jumlah MK, total SKS, status bentrok, waktu WIB |
| Revisi Slot Jadwal | `POST /api/jadwal/revisi` | `notifyRevisiJadwal` | Kode/nama MK & kelas, jadwal lama → baru, aktor pengubah, status konflik, waktu WIB |
| Publikasi Jadwal | `POST /api/jadwal/publish` | `notifyPublikasiJadwal` | Periode, versi publikasi (`v1.N`), total sesi, status 0 bentrok, waktu WIB |

Contoh format pesan notifikasi yang diterima admin:

```text
🔔 PREFERENSI DOSEN BARU

Dosen: Ir. Asroni, S.T., M.Eng (AS)
Hari Bebas Mengajar: Jumat
Preferensi Waktu: Pagi
Alasan: Riset laboratorium
Status: Terakomodir
Waktu: 22 Des 2026, 13.00 WIB
```

### Bukti Pengujian Notifikasi

Riwayat notifikasi di chat `JadwalinBot` dari proses bisnis web (Tes Tahap 1, Preferensi Dosen `Ir. Asroni, S.T., M.Eng`, Simpan Pra-KRS `Andi Pratama / 20240140001`, dan Publikasi Jadwal `v1.0` — 28 sesi, 0 bentrok):

![Riwayat Notifikasi Proses Bisnis pada Chat JadwalinBot](./week14-web-process.jpeg)

Notifikasi push real-time di perangkat admin saat preferensi dosen disimpan:

![Notifikasi Push Banner di Perangkat Admin](./week14-telegram-notif1.jpeg)
![Detail Notifikasi Push di Perangkat Admin](./week14-telegram-notif2.jpeg)

---

## 4. Implementasi Bot Command & Otorisasi Admin

Seluruh command bersifat dinamis (mengambil data backend lewat `jadwalSummaryService`) dan menggunakan `bot.command(...)` sesuai API `node-telegram-bot-api` v2.5.0:

| Command | Hak Akses | Sumber Data Backend | Respons |
|---|---|---|---|
| `/start` | Publik (respons berbeda) | `config.appName`, `isAdminChat` | Admin mendapat menu perintah & info notifikasi; non-admin mendapat pesan penolakan sopan. |
| `/status` | Khusus Admin | `jadwalSummaryService.getSystemSummary()` | Periode aktif, status jadwal, total sesi, total konflik, status Pra-KRS, ringkasan master data, dan sumber data (`PostgreSQL` / `Memory Fallback`). |
| `/preferensi` | Khusus Admin | `jadwalSummaryService.getPreferensiDosenList()` | Daftar preferensi hari bebas mengajar dosen (maks. 15 entri pertama beserta overflow counter). |
| `/konflik` | Khusus Admin | `jadwalSummaryService.getKonflikSummary()` | Konfirmasi bebas bentrok jika 0 konflik, atau rekap per kode (`HC-01`, `HC-02`, `HC-03`, `HC-LAB`) dan detail konflik. |

Untuk pengguna selain `TELEGRAM_CHAT_ID`, perintah `/status`, `/preferensi`, dan `/konflik` langsung membalas **`⛔ Akses ditolak`** tanpa mengakses service backend.

### Bukti Pengujian Bot Command

![Pengujian Bot Command di Telegram](./week14-bot-commands.jpeg)

---

## 5. Pengujian Integrasi & Analisis Kendala

### Skenario Pengujian Manual

| No | Skenario | Langkah | Hasil yang Diharapkan | Status |
|---|---|---|---|---|
| 1 | Jalankan web & bot bersamaan | Jalankan `npm run dev` dengan `.env` valid | Server Express berjalan dan terminal menampilkan `[Telegram Bot] Aktif dengan mode Long Polling (/start, /status, /preferensi, /konflik).` tanpa error polling | Berhasil |
| 2 | Proses bisnis web → notifikasi Telegram | Login melalui web dan lakukan simpan preferensi dosen / Pra-KRS / revisi / publikasi jadwal | Data tersimpan di aplikasi web dan notifikasi otomatis masuk ke Telegram admin setelah proses berhasil | Berhasil (Preferensi Dosen, Simpan Pra-KRS `20240140001`, Publikasi Jadwal `v1.0`) |
| 3 | Bot command mengambil data backend | Kirim `/start`, `/status`, `/preferensi`, `/konflik` dari akun admin | Bot membalas sesuai data riil aplikasi (bukan balasan statis) | Berhasil (`/start`, `/status`, `/preferensi`, `/konflik` — Sumber Data: PostgreSQL) |
| 4 | Otorisasi non-admin | Kirim `/status`, `/preferensi`, atau `/konflik` dari chat ID selain `TELEGRAM_CHAT_ID` | Bot membalas `⛔ Akses ditolak` dan tidak membocorkan data aplikasi | Terverifikasi otomatis (`botCommands.test.js`) |
| 5 | Ketahanan saat notifikasi gagal (fail-safe) | Simulasikan error pengiriman Telegram saat menjalankan proses bisnis | Proses bisnis web tetap berhasil (HTTP 200), error hanya dicatat ke log server | Terverifikasi otomatis (`telegramService.test.js`) |

### Validasi Otomatis (`npm test`)

Pengujian otomatis Vitest + Supertest dijalankan dengan hasil **11 test files, 58 test cases passed**, termasuk:
- `tests/unit/services/telegramService.test.js` (6 test): validasi `isAdminChat`, skip saat env kosong/placeholder, pengiriman via `bot.api.sendMessage`, sifat fail-safe saat API gagal, formatter 4 notifikasi bisnis, dan uji integrasi `POST /api/jadwal/prakrs/simpan` tetap HTTP `200` ketika Telegram menolak dengan error.
- `tests/unit/services/botCommands.test.js` (6 test): formatter status/preferensi/konflik, registrasi 4 command, perilaku `/start`, penolakan non-admin tanpa memanggil backend, respons data untuk admin, dan error handling ramah.

Ringkasan output terminal `npm test`:

```text
 Test Files  11 passed (11)
      Tests  58 passed (58)
   Duration  4.20s
```

![Hasil Pengujian Otomatis npm test](./week14-test-result.png)

### Analisis Kendala & Solusi

1. **Perubahan API pada `node-telegram-bot-api` v2.5.0**
   - *Sumber temuan:* Error runtime saat uji koneksi Tahap 1 (`node -e "require('./services/telegramService').sendAdminMessage(...)"`) yang menghasilkan `TypeError: TelegramBot is not a constructor`, dilanjutkan inspeksi `node_modules/node-telegram-bot-api/package.json` (v2.5.0) dan `README.md` / `dist/core/bot.d.cts`.
   - *Kendala:* Pemasangan `npm install node-telegram-bot-api` menginstal versi terbaru **v2.5.0** yang merupakan rewrite penuh tanpa kompatibilitas v1, sehingga `new TelegramBot(...)` memunculkan `TypeError: TelegramBot is not a constructor`.
   - *Solusi:* Menyesuaikan `config/telegram.js`, `services/telegramService.js`, `bot/bot.js`, dan seluruh command handler ke API v2.5.0 (`const { Bot } = require('node-telegram-bot-api')`, `bot.api.sendMessage({ chat_id, text })`, `bot.command(name, ctx => ctx.reply(...))`, `bot.startPolling(...)`, `bot.isRunning()`, `bot.stop()`, dan `bot.close()`).

2. **Batas waktu Pra-KRS (`published_at`) sudah lewat pada database seed**
   - *Sumber temuan:* Uji manual halaman Pra-KRS saat login sebagai Mahasiswa (`20240140001`), dilanjutkan penelusuran fungsi `validatePraKrsAccess()` di `controllers/apiController.js` serta data awal `seeders/20261116000007-seed-periode-dan-jadwal.js`.
   - *Kendala:* Validasi `validatePraKrsAccess()` membandingkan kolom `published_at` periode aktif terhadap tanggal hari ini; jika database di-seed pada tanggal sebelumnya, akses Pra-KRS Mahasiswa tertutup otomatis.
   - *Solusi:* Memperbarui batas waktu periode aktif melalui panel Admin (**Data Master → Periode**) ke tanggal masa depan dengan status `Terpublikasi` sebelum melakukan uji simpan Pra-KRS.

3. **Kebocoran `.env` lokal saat `npm test`**
   - *Sumber temuan:* Log `stderr` saat menjalankan `npm test` pada `tests/integration/security.test.js` (`[Telegram] Gagal mengirim notifikasi ke admin: Network request failed: sendMessage`), dilanjutkan penelusuran ke `dotenv.config({ override: true })` di `config/index.js` yang menimpa placeholder `tests/setup/test-setup.js`.
   - *Kendala:* Getter `geminiApiKey` dan `geminiModel` di `config/index.js` memanggil `dotenv.config({ override: true })`, sehingga saat `getBaseData()` dipanggil dalam pengujian integrasi, nilai placeholder Telegram dari `tests/setup/test-setup.js` tertimpa oleh `.env` lokal.
   - *Solusi:* Menambahkan guard `if (process.env.NODE_ENV !== 'test')` pada kedua getter di `config/index.js` agar pengujian otomatis tetap terisolasi dan tidak pernah mengirim notifikasi ke Telegram nyata.

---

## Kesimpulan

Integrasi Telegram Bot pada **Jadwalin** telah berhasil diimplementasikan menggunakan mode **Long Polling** dengan pemisahan tanggung jawab modular dan prinsip **DRY**. Bot mampu mengirimkan notifikasi otomatis secara fail-safe dari proses bisnis akademik utama sekaligus menyediakan command administratif (`/start`, `/status`, `/preferensi`, `/konflik`) yang terproteksi oleh `TELEGRAM_CHAT_ID` dan membaca data langsung dari backend aplikasi.

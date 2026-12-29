# Laporan Load Testing & Analisis Log/Error — Week 15

- **Peran:** Orang 5 — Load Testing & Analisis Error (Performance)
- **Branch Pengujian:** `fadil` (berbasis fast-forward merge `origin/nanaa` `cc22b44`; branch `main` tidak diubah)
- **Tanggal Pengujian:** 29 Desember 2026
- **Tujuan Dokumen:** Bahan integrasi Bagian **6** dan **7** pada `tugas/week15-tugas.md` (untuk Orang 6 — Dokumentasi & Integrasi).

---

## 6. Konfigurasi dan Hasil Load Testing

### A. Script Uji Beban
- **File Script:** `scripts/load-test.js` (Node.js built-in `http` / `https`, tanpa dependency eksternal)
- **Script Analisis Log:** `scripts/analyze-logs.js` (membaca `logs/logger.md` dan menghitung metrik sisi server serta error berulang)
- **Unit Test Pendukung:** `tests/unit/scripts/loadTest.test.js` dan `tests/unit/scripts/analyzeLogs.test.js`
- **Shortcut NPM:**
  - `npm run test:load` → menjalankan load testing dengan konfigurasi default (`200` request, concurrency `20`, target `http://localhost:3000`, endpoint `/health` dan `/`)
  - `npm run analyze:logs` → menganalisis `logs/logger.md`

### B. Fitur Script `scripts/load-test.js`
- Mengirim HTTP request nyata ke server aplikasi yang sedang berjalan.
- Konfigurasi **jumlah request**, **concurrency**, **timeout**, **target URL**, **endpoint**, dan **run-id** (`X-Request-Id` prefix) dapat diubah melalui argumen CLI atau environment variable.
- Mengukur durasi setiap request dengan `process.hrtime.bigint()`.
- Menghitung `p50`, `p95`, `p99` (metode *nearest-rank*), `min`, `avg`, `max`, dan `RPS`.
- Mengklasifikasikan request berhasil (`2xx`/`3xx`) dan gagal (`4xx`, `5xx`, `Timeout`, `Network Error`) berdasarkan HTTP status dan event socket.
- Menampilkan hasil dalam format tabel Markdown siap pakai (termasuk tabel **Rekapitulasi Error**).

### C. Cara Menjalankan
```powershell
# Default (200 request, concurrency 20, /health dan /)
npm run test:load

# Konfigurasi kustom
npm run test:load -- --url http://localhost:3000 --requests 200 --concurrency 20 --timeout 5000 --endpoints /health,/,/api/status --run-id w15main

# Menggunakan environment variable
$env:LOAD_TEST_REQUESTS=300; $env:LOAD_TEST_CONCURRENCY=30; npm run test:load

# Analisis log hasil pengujian berdasarkan Run ID
npm run analyze:logs -- --file logs/logger.md --request-id-prefix w15main
```

### D. Kondisi Lingkungan Pengujian
- **Runtime:** Node.js `v26.13.1`, server `node app.js` (`NODE_ENV=development`)
- **Target URL:** `http://localhost:3000`
- **HTTP Keep-Alive:** Aktif (`maxSockets` = concurrency)
- **Timeout per Request:** `5000 ms`
- **Probe `GET /health`:** HTTP `200` — `{"status":"ok","service":"jadwalin","timestamp":"2026-12-29T13:53:17.470Z","uptimeDetik":5}` (`X-Request-Id: f88dc241-f8cd-484e-a6df-8d6ed5b8e2db`)
- **Probe `GET /ready`:** HTTP `503` (PostgreSQL belum aktif/tidak terhubung di lingkungan uji), sehingga endpoint `/` dan `/api/status` berjalan pada mode **`memory-fallback`**.
- **Endpoint yang Diuji:**
  - `GET /health` — respons dasar server (JSON ringan).
  - `GET /` — halaman utama aplikasi (EJS render penuh + `getBaseData()`).
  - `GET /api/status` — endpoint API publik read-only yang aman diuji berulang kali (tambahan pada skenario utama).

---

### E. Tabel Hasil Load Testing Utama (`w15main`)

- **Run ID:** `w15main`
- **Target URL:** `http://localhost:3000`
- **Jumlah Request:** `200` per endpoint (total `600` request)
- **Concurrency:** `20`
- **Timeout:** `5000 ms`
- **Waktu Eksekusi:** `2026-12-29T13:53:18.297Z` s.d. `2026-12-29T13:53:24.403Z`

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
|---|---:|---:|---:|---:|---|
| `/health` | 15.20 ms | 37.39 ms | 39.71 ms | 985.00 | 200: 200 |
| `/` | 353.72 ms | 970.88 ms | 972.86 ms | 47.26 | 200: 200 |
| `/api/status` | 160.30 ms | 171.39 ms | 200.62 ms | 120.03 | 200: 200 |

#### Detail Metrik Utama (`w15main`)

| Endpoint | Requests | Concurrency | Berhasil | Gagal | 4xx | 5xx | Timeout | Net Err | Min | Avg | Max | Durasi Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `/health` | 200 | 20 | 200 | 0 | 0 | 0 | 0 | 0 | 11.25 ms | 17.22 ms | 53.00 ms | 203.05 ms |
| `/` | 200 | 20 | 200 | 0 | 0 | 0 | 0 | 0 | 37.16 ms | 407.32 ms | 973.55 ms | 4232.18 ms |
| `/api/status` | 200 | 20 | 200 | 0 | 0 | 0 | 0 | 0 | 22.54 ms | 155.38 ms | 216.33 ms | 1666.29 ms |

---

### F. Tabel Perbandingan Beban Bertingkat (`/health` dan `/`)

| Run ID | Endpoint | Requests | Concurrency | Berhasil | Gagal | p50 | p95 | p99 | RPS | Min | Avg | Max | Durasi Total | HTTP Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `w15c10` | `/health` | 100 | 10 | 100 | 0 | 8.69 ms | 41.55 ms | 44.91 ms | 632.10 | 3.89 ms | 12.97 ms | 61.46 ms | 158.20 ms | 200: 100 |
| `w15main` | `/health` | 200 | 20 | 200 | 0 | 15.20 ms | 37.39 ms | 39.71 ms | 985.00 | 11.25 ms | 17.22 ms | 53.00 ms | 203.05 ms | 200: 200 |
| `w15c50` | `/health` | 500 | 50 | 500 | 0 | 26.36 ms | 67.77 ms | 73.73 ms | 1435.65 | 18.74 ms | 30.21 ms | 88.36 ms | 348.27 ms | 200: 500 |
| `w15c10` | `/` | 100 | 10 | 100 | 0 | 175.46 ms | 205.62 ms | 222.59 ms | 55.96 | 37.44 ms | 171.46 ms | 240.48 ms | 1787.01 ms | 200: 100 |
| `w15main` | `/` | 200 | 20 | 200 | 0 | 353.72 ms | 970.88 ms | 972.86 ms | 47.26 | 37.16 ms | 407.32 ms | 973.55 ms | 4232.18 ms | 200: 200 |
| `w15c50` | `/` | 500 | 50 | 500 | 0 | 832.82 ms | 1834.94 ms | 2155.99 ms | 54.30 | 41.50 ms | 881.04 ms | 2563.15 ms | 9208.77 ms | 200: 500 |

---

## 7. Analisis Log, Error, dan Kendala

### A. Status Pengujian Aplikasi
Seluruh pengujian beban (`w15main`: **600 request**, `w15c10`: **200 request**, `w15c50`: **1.000 request** — total **1.800 HTTP request**) berjalan **tanpa error**. Tidak ada error buatan yang dibuat secara sengaja.

### B. Rekapitulasi Error

#### Skenario Utama (`w15main` — 600 request)
| Status | Jumlah | Keterangan |
|---|---:|---|
| 200 OK | 600 | Request berhasil. |
| 4xx | 0 | Client error. |
| 5xx | 0 | Server error. |
| Timeout | 0 | Request melewati batas waktu (5000 ms). |
| Network Error | 0 | Gagal terhubung / error socket. |

#### Total Gabungan Seluruh Skenario (`w15` — 1.800 request)
| Status | Jumlah | Keterangan |
|---|---:|---|
| 200 OK | 1800 | Request berhasil (`GET /health`: 800, `GET /`: 800, `GET /api/status`: 200). |
| 4xx | 0 | Client error. |
| 5xx | 0 | Server error. |
| Timeout | 0 | Request melewati batas waktu (5000 ms). |
| Network Error | 0 | Gagal terhubung / error socket. |

*(Catatan: sebelum beban dimulai, satu probe kesiapan `GET /ready` mengembalikan HTTP `503` karena layanan PostgreSQL belum aktif di lingkungan uji. Probe tersebut bukan bagian dari 1.800 request load testing.)*

---

### C. Analisis Log HTTP (`logs/logger.md`)

Hasil pembacaan `logs/logger.md` menggunakan `node scripts/analyze-logs.js`:
- **Korelasi `X-Request-Id`:** Seluruh **600/600** baris untuk `w15main` dan **1.800/1.800** baris untuk gabungan prefix `w15` tercatat lengkap di `logs/logger.md` dengan `0` baris hilang dan `0` error `4xx`/`5xx`.
- **Perbandingan Durasi Sisi Server (`logs/logger.md`) vs End-to-End Klien (`w15main`):**

| Endpoint | Jumlah | Server p50 | Server p95 | Server p99 | Server Max | Klien p50 | Klien p95 | Klien p99 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `GET /health` | 200 | 0.30 ms | 0.40 ms | 0.50 ms | 3.60 ms | 15.20 ms | 37.39 ms | 39.71 ms |
| `GET /` | 200 | 17.20 ms | 946.90 ms | 957.60 ms | 962.30 ms | 353.72 ms | 970.88 ms | 972.86 ms |
| `GET /api/status` | 200 | 7.30 ms | 10.00 ms | 12.40 ms | 18.10 ms | 160.30 ms | 171.39 ms | 200.62 ms |

- **Ringkasan Log Gabungan (`w15` — 1.800 baris):**
  - `GET /health` (800 baris): min `0.10 ms`, avg `0.21 ms`, p50 `0.20 ms`, p95 `0.30 ms`, p99 `0.50 ms`, max `3.60 ms`.
  - `GET /` (800 baris): min `12.70 ms`, avg `126.84 ms`, p50 `16.50 ms`, p95 `1383.70 ms`, p99 `1421.80 ms`, max `1432.10 ms`.
  - `GET /api/status` (200 baris): min `5.70 ms`, avg `7.72 ms`, p50 `7.30 ms`, p95 `10.00 ms`, p99 `12.40 ms`, max `18.10 ms`.
- **Error Berulang (4xx / 5xx):** Tidak ditemukan error `4xx` maupun `5xx` pada 1.800 baris log pengujian beban.

---

### D. Analisis Log Runtime Server (`stderr`)
Dari `2.005` baris `stderr` selama seluruh rangkaian startup + pengujian:

| Pesan Log | Jumlah | Keterangan |
|---|---:|---|
| `injected env (...) from .env` | 2002 | Muncul berulang akibat `dotenv.config({ override: true })` dipanggil di dalam getter `config.geminiApiKey` / `config.geminiModel` (`config/index.js`) setiap kali diakses oleh `getBaseData()` pada `/` dan `/api/status` (2 kali saat startup + rata-rata 2 kali per request non-`/health` dari 1.000 request). |
| `[Database] Belum aktif / tidak terhubung...` | 1 | Muncul sekali saat startup karena PostgreSQL tidak aktif; aplikasi otomatis memakai fallback memori. |
| `[Telegram Bot] Long Polling berhenti karena error: Network request failed: getMe` | 1 | Muncul sekali karena lingkungan uji tidak terhubung ke internet/Telegram API. |
| `[Readiness] Database unavailable:` | 1 | Muncul sekali dari probe `GET /ready` (HTTP `503`). |

---

### E. Kendala & Analisis Performa
1. **Perbedaan Tajam `/health` vs `/`:** `/health` sangat ringan (RPS naik dari `632.10` → `985.00` → `1435.65` saat concurrency `10` → `20` → `50`, durasi sisi server `p50 = 0.20–0.30 ms`). Sebaliknya, `/` tertahan di kisaran **47–56 RPS** meskipun concurrency dinaikkan hingga `50`, dengan `p50` klien meningkat dari `175.46 ms` (c=10) → `353.72 ms` (c=20) → `832.82 ms` (c=50) dan `max` mencapai `2563.15 ms` (mendekati setengah batas timeout `5000 ms`). Hal ini menunjukkan antrean event loop karena pekerjaan sinkron/CPU per request pada `getBaseData()` + `validateGeneratedSchedule()` + rendering EJS penuh.
2. **Pembacaan `.env` Berulang per Request:** Munculnya `2.002` baris `injected env` pada `stderr` membuktikan bahwa `dotenv.config({ override: true })` dijalankan berulang kali secara sinkron pada setiap request `/` dan `/api/status` (bukan hanya sekali saat aplikasi boot). Hal ini memperbesar overhead I/O dan latensi tail (`p95`/`p99`).
3. **Lonjakan Tail Latency `GET /` di Sisi Server:** Pada `w15main`, `p50` sisi server `/` hanya `17.20 ms`, namun `p95` melonjak ke `946.90 ms` dan `p99` ke `957.60 ms` saat permintaan berjalan bersamaan dan menunggu pengecekan kesiapan database awal sebelum cache `isDatabaseReady()` (15 detik) aktif.
4. **Ketidaksesuaian Format Header `logs/logger.md`:** File `logs/logger.md` yang sudah ada sebelumnya memiliki header **6 kolom** (`Waktu | Method | URL | Status | Durasi | IP`), sedangkan middleware logger terbaru (Week 15) menulis baris **7 kolom** (menambahkan kolom `Request ID`). Dari total `3.981` baris, terdapat `309` baris lama 6 kolom dan `3.672` baris baru 7 kolom yang tidak sejajar dengan header tabel.
5. **Keterbatasan Lingkungan Uji (PostgreSQL Offline):** Karena PostgreSQL belum aktif saat pengujian, hasil ini mencerminkan performa mode `memory-fallback` dan belum mengukur beban pool koneksi atau query PostgreSQL yang sesungguhnya.

---

### F. Bukti Verifikasi Unit & Integration Test
- Perintah: `npm test`
- Hasil: **`14 passed (14)`** file test, **`71 passed (71)`** test (durasi `5.04s`), termasuk `tests/integration/monitoring.test.js`, `tests/unit/scripts/loadTest.test.js`, dan `tests/unit/scripts/analyzeLogs.test.js`.

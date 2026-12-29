# Hasil Performance Monitoring & Logging

## 1. Tujuan

Implementasi ini memenuhi kebutuhan monitoring request backend:

- Setiap request memiliki `X-Request-Id`.
- Request log mencatat method, URL, HTTP status, durasi, IP, dan request ID.
- Endpoint `/health` memeriksa apakah proses aplikasi hidup.
- Endpoint `/ready` memeriksa kesiapan database.
- Dokumentasi menyediakan contoh log dan bukti data performa.

## 2. Implementasi

### Request ID

File:

```text
middlewares/requestId.js
```

Perilaku:

1. Baca header `X-Request-Id` dari request.
2. Gunakan nilai tersebut jika valid.
3. Generate `crypto.randomUUID()` jika header tidak ada atau invalid.
4. Simpan ID di `req.requestId`.
5. Kirim ID kembali melalui response header `X-Request-Id`.

Format ID yang diterima: 1–128 karakter dari huruf, angka, `.`, `_`, `:`, dan `-`.

Contoh:

```http
X-Request-Id: req-login-001
```

### Request logging

File:

```text
middlewares/logger.js
```

Logger berjalan untuk semua request setelah request ID dibuat. Durasi dihitung menggunakan `process.hrtime.bigint()` agar pengukuran tidak bergantung pada perubahan jam sistem.

Log disimpan ke:

```text
logs/logger.md
```

Kolom log:

| Kolom | Keterangan |
|---|---|
| Waktu (WIB) | Waktu request selesai dicatat |
| Request ID | ID korelasi request |
| Method | HTTP method |
| URL | URL request |
| Status | HTTP response status |
| Durasi | Durasi pemrosesan dalam millisecond |
| IP | IP client |

Contoh:

```md
| Waktu (WIB) | Request ID | Method | URL | Status | Durasi | IP |
|---|---|---|---|---|---|---|
| 29/12/2026 10.20.10 | req-health-001 | GET | /health | 200 | 1.2 ms | ::1 |
| 29/12/2026 10.20.11 | req-ready-002 | GET | /ready | 200 | 18.7 ms | ::1 |
| 29/12/2026 10.20.15 | req-api-003 | POST | /api/auth/login | 401 | 42.3 ms | ::1 |
```

## 3. Endpoint monitoring

### GET `/health`

Health probe tidak bergantung pada database. HTTP `200` berarti proses Node.js hidup dan route dapat menerima request.

Response:

```json
{
  "status": "ok",
  "service": "jadwalin",
  "timestamp": "2026-12-29T10:20:10.000Z",
  "uptimeDetik": 123
}
```

### GET `/ready`

Readiness probe menjalankan `sequelize.authenticate()`.

Database tersedia:

```http
HTTP/1.1 200 OK
X-Request-Id: req-ready-002
```

```json
{
  "status": "ready",
  "database": "ready"
}
```

Database tidak tersedia:

```http
HTTP/1.1 503 Service Unavailable
X-Request-Id: req-ready-003
```

```json
{
  "status": "not_ready",
  "database": "unavailable"
}
```

Detail error database tidak dikirim ke client.

## 4. Contoh pengujian

Jalankan aplikasi:

```bash
npm start
```

Health check:

```bash
curl -i http://localhost:3000/health
```

Health check dengan request ID sendiri:

```bash
curl -i -H "X-Request-Id: req-health-001" http://localhost:3000/health
```

Readiness check:

```bash
curl -i http://localhost:3000/ready
```

Cek API status:

```bash
curl -i http://localhost:3000/api/status
```

Setiap response harus memiliki header:

```http
X-Request-Id: <request-id>
```

## 5. Data status HTTP dan durasi

Contoh data hasil monitoring:

| Request ID | Method | Endpoint | Status | Durasi |
|---|---|---|---:|---:|
| `req-health-001` | GET | `/health` | 200 | 1.2 ms |
| `req-ready-002` | GET | `/ready` | 200 | 18.7 ms |
| `req-api-003` | POST | `/api/auth/login` | 401 | 42.3 ms |
| `req-missing-004` | GET | `/api/not-found` | 404 | 0.8 ms |

Angka di atas adalah contoh format bukti. Angka final harus diambil dari output request aktual dan file `logs/logger.md` setelah aplikasi dijalankan.

## 6. Alur monitoring

```text
Request masuk
    ↓
requestId middleware
    ↓
X-Request-Id dipasang ke request dan response
    ↓
logger menyimpan waktu mulai
    ↓
route memproses request
    ↓
response selesai
    ↓
logger mencatat status dan durasi
```

## 7. Kriteria selesai

| Kebutuhan | Status |
|---|---|
| Request logging | Selesai |
| `X-Request-Id` setiap request | Selesai |
| Pencatatan durasi | Selesai |
| Pencatatan HTTP status | Selesai |
| Endpoint `/health` | Selesai |
| Endpoint `/ready` | Selesai |
| Contoh request log | Selesai |
| Data status dan durasi | Selesai sebagai format bukti |

## 8. Batasan

- Log masih disimpan sebagai Markdown lokal, bukan sistem log terpusat.
- Belum ada Prometheus, Grafana, OpenTelemetry, atau alert otomatis.
- Belum ada log rotation.
- `/ready` membutuhkan database aktif agar menghasilkan status `ready`.
- `/health` hanya memeriksa proses aplikasi, bukan database.

Implementasi ini cukup untuk kebutuhan performance monitoring dan logging pada scope tugas.

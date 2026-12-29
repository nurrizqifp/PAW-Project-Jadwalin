# Jadwalin API Documentation

Dokumentasi ini mencakup API backend Express pada prefix `/api`. FrontEnd, route HTML, dan view EJS tidak termasuk.

## 1. Informasi umum

- **Base URL lokal:** `http://localhost:3000/api` (port mengikuti `PORT` pada `.env`)
- **Format request:** `application/json`
- **Format response JSON:** umumnya `{ "sukses": boolean, "pesan": string, ... }`
- **Encoding:** UTF-8
- **Body limit:** 16 KB
- **Timezone:** timestamp response memakai ISO-8601 UTC

Contoh header:

```http
Content-Type: application/json
Authorization: Bearer <JWT>
```

### Autentikasi

API menerima JWT dari salah satu sumber berikut:

1. Header `Authorization: Bearer <JWT>`
2. Cookie HTTP-only `jwt` (cookie `token` juga diterima untuk kompatibilitas)

JWT berlaku 7 hari. Login memasang cookie `jwt`; logout menghapus `jwt`, `token`, dan `userRole`.

Role tersedia: `admin`, `dosen`, `mahasiswa`.

Pada environment bukan production, middleware juga mendukung `?asRole=admin|dosen|mahasiswa` atau `?role=...` untuk mock role development. Jangan pakai fitur ini di production.

### Error umum

```json
{
  "sukses": false,
  "pesan": "Pesan kesalahan"
}
```

- `400` input atau query tidak valid
- `401` token tidak ada, tidak valid, atau kedaluwarsa
- `403` role tidak berwenang atau resource belum boleh diakses
- `404` resource/endpoint tidak ditemukan
- `409` konflik state, misalnya publikasi atau revisi menghasilkan bentrok
- `422` input valid secara bentuk tetapi melanggar aturan bisnis
- `500` kesalahan server
- `502` layanan AI upstream gagal
- `503` layanan AI belum dikonfigurasi

Unknown API route menghasilkan `404` JSON:

```json
{ "sukses": false, "pesan": "Endpoint '/api/...' tidak ditemukan." }
```

---

## 2. Endpoint ringkas

| Method | Path | Auth | Role |
|---|---|---|---|
| POST | `/auth/login` | Tidak | Semua |
| POST | `/auth/forgot-password` | Tidak | Semua |
| GET | `/auth/me` | Ya | Semua |
| POST | `/auth/profile` | Ya | Semua |
| POST | `/auth/password` | Ya | Semua |
| POST | `/auth/logout` | Ya | Semua |
| GET | `/status` | Tidak | Semua |
| GET | `/jadwal` | Tidak | Tamu; filter role bila login |
| GET | `/jadwal/` | Opsional | Semua |
| POST | `/jadwal/prakrs` | Ya | mahasiswa, admin |
| POST | `/jadwal/prakrs/simpan` | Ya | mahasiswa, admin |
| POST | `/jadwal/revisi` | Ya | admin |
| POST | `/jadwal/publish` | Ya | admin |
| POST | `/chat` | Ya | Semua role |
| GET | `/constraints` | Ya | admin |
| GET | `/constraints/` | Ya | admin, dosen |
| POST | `/constraints/hard` | Ya | admin |
| POST | `/constraints/preferensi` | Ya | admin, dosen |
| DELETE | `/constraints/preferensi/:id` | Ya | dosen, admin |
| GET | `/master` | Ya | admin |
| POST | `/master` | Ya | admin |
| PUT/DELETE | `/master/dosen/:id` | Ya | admin |
| PUT/DELETE | `/master/matkul/:id` | Ya | admin |
| PUT/DELETE | `/master/ruangan/:id` | Ya | admin |
| PUT/DELETE | `/master/mahasiswa/:id` | Ya | admin |
| PUT/DELETE | `/master/periode/:id` | Ya | admin |
| POST | `/generate` | Ya | admin |
| GET | `/admin/backup-postgres` | Ya | admin |
| GET | `/notifikasi/` | Ya | Semua role |
| PUT | `/notifikasi/read-all` | Ya | Semua role |
| PUT | `/notifikasi/:id/read` | Ya | Semua role |

> `/jadwal` dan `/constraints` memiliki dua implementasi route: handler legacy pada `routes/api.js` dan handler modular yang dimount setelahnya. Express menjalankan handler pertama yang mengirim response. Dokumentasi di bawah memisahkan perilaku yang terverifikasi dari masing-masing path penting.

---

## 3. Authentication

### POST `/auth/login`

Login dengan username/NIM/NIDN.

Request:

```json
{
  "username": "admin",
  "password": "password123"
}
```

Validasi: username 3–20 karakter, hanya huruf/angka/titik/underscore/dash; password 6–32 karakter.

Response `200`:

```json
{
  "sukses": true,
  "pesan": "Login berhasil.",
  "data": {
    "user": {
      "id": 1,
      "username": "admin",
      "nama": "Administrator Jadwalin",
      "role": "admin",
      "refId": null
    }
  }
}
```

`401` dipakai untuk username/password salah. `400` dipakai untuk validasi gagal.

### POST `/auth/forgot-password`

Memvalidasi email institusi. Endpoint saat ini mengembalikan pesan sukses; implementasi tidak mengirim email reset aktual.

```json
{ "email": "nama@ft.umy.ac.id" }
```

Domain valid: `@ft.umy.ac.id`, `@mail.umy.ac.id`, `@umy.ac.id`. Response `200` berisi pesan instruksi pemulihan.

### GET `/auth/me`

Mengembalikan payload JWT dan detail `Dosen`/`Mahasiswa` jika ada.

Response:

```json
{ "sukses": true, "pesan": "Data profil berhasil diambil.", "data": { "user": {}, "detail": {} } }
```

### POST `/auth/profile`

Update profil. Semua field wajib:

```json
{ "nama": "Nama Pengguna", "email": "nama@umy.ac.id", "telepon": "+6281234567890" }
```

Nama 3–60 karakter; email harus domain institusi; telepon 10–15 digit dengan awalan `+` opsional. Untuk dosen/mahasiswa, `nama` disimpan ke tabel detail. JWT baru dipasang ke cookie.

### POST `/auth/password`

```json
{
  "currentPassword": "password-lama",
  "newPassword": "password-baru",
  "confirmPassword": "password-baru"
}
```

Password baru minimal 8 karakter. `400` bila password lama salah atau konfirmasi berbeda; `404` bila akun tidak ada.

### POST `/auth/logout`

Menghapus cookie autentikasi. Response `200`:

```json
{ "sukses": true, "pesan": "Logout berhasil. Sesi telah diakhiri." }
```

---

## 4. Status dan jadwal

### GET `/status`

Health/status summary tanpa auth. Response memuat `status`, `aplikasi`, `uptimeDetik`, `waktuServer`, `statusJadwal`, `totalKonflik`, `daftarKonflik`, `totalSesi`, `zeroClash`, `environment`, `periode`, `master`, dan `dataSource` bila database tersedia.

### GET `/jadwal`

Daftar jadwal publik. Query:

| Parameter | Tipe | Aturan |
|---|---|---|
| `dosen` | string | pencarian nama/inisial, max 120 |
| `ruang` | string | pencarian kode, max 40 |
| `kelas` | string | 1–5 alfanumerik; di-uppercase |
| `hari` | enum | `Senin`–`Sabtu` atau `Semua` |
| `semester` | integer | 1–8 |
| `peminatan` | string | max 10 |
| `periodeId` | integer | positif |

Tamu hanya melihat periode `Terpublikasi`. Admin dapat melihat periode non-Arsip terbaru atau periode berdasarkan `periodeId`. Dosen otomatis dibatasi ke sesi yang mereka ampu.

Response utama:

```json
{
  "sukses": true,
  "statusJadwal": "Terpublikasi",
  "periode": {
    "id": 1,
    "nama": "Semester Gasal 2026/2027",
    "tahunAkademik": "2026/2027",
    "semesterTipe": "Ganjil",
    "status": "Terpublikasi",
    "generatedAt": "2026-01-01T00:00:00.000Z",
    "publishedAt": "2026-01-02T00:00:00.000Z",
    "versi": "v1.0"
  },
  "totalKonflik": 0,
  "daftarKonflik": [],
  "canPublish": false,
  "jumlah": 1,
  "data": [
    {
      "id": 1,
      "periodeId": 1,
      "kodeMatkul": "TI001",
      "mataKuliah": "Pemrograman",
      "sks": 3,
      "semester": 1,
      "jenis": "Teori",
      "kelas": "A",
      "kelasList": ["A"],
      "hari": "Senin",
      "jamMulai": "07:00",
      "jamSelesai": "08:40",
      "ruang": "F4.01",
      "gedung": "F4",
      "tipeRuang": "Ruang Kuliah",
      "dosenInisial": "ABC",
      "dosen": "Nama Dosen",
      "dosenList": [{ "id": 1, "inisial": "ABC", "nama": "Nama Dosen" }],
      "isPilihan": false,
      "peminatanKode": null,
      "isLabValid": true,
      "melewatiIstirahat": false
    }
  ]
}
```

Jika belum ada periode publik, response tetap `200` dengan `data: []`, `periode: null`, dan pesan belum ada jadwal.

Konflik hard constraint: `HC-01` bentrok dosen, `HC-02` bentrok ruangan, `HC-03` jeda Dhuhur 11:30–12:10, `LAB-MATCH` praktikum bukan di laboratorium. `daftarKonflik` hanya dikirim untuk admin.

### POST `/jadwal/prakrs`

Membuat rekomendasi Pra-KRS. Role: `mahasiswa`, `admin`.

```json
{
  "semester": 5,
  "angkatan": 2024,
  "nama": "Haidar Mahasiswa",
  "nimSuffix": "001",
  "kodeMatkulList": ["TI001", "TI002"],
  "prefKelas": "B",
  "prefHari": "Semua",
  "prefWaktu": "Pagi",
  "variasiIndex": 0,
  "kelasPerMatkul": { "TI001": "B" }
}
```

`semester` 1–8, `angkatan` 2018–2030, `nimSuffix` tepat 3 digit. Endpoint menolak jika Pra-KRS ditutup (`403`) atau semester tidak sesuai paritas periode aktif (`422`). Response memuat `profil`, `rekomendasiSesi`, `totalSks`, dan hasil rekomendasi solver.

### POST `/jadwal/prakrs/simpan`

Menyimpan rencana Pra-KRS ke memory model dan database bila user memiliki identitas mahasiswa.

```json
{
  "semester": 5,
  "kodePeminatan": "SE",
  "prefKelas": "B",
  "prefWaktu": "Pagi",
  "kodeMatkulList": ["TI001"],
  "variasiIndex": 0,
  "kelasPerMatkul": { "TI001": "B" },
  "selectedSesis": []
}
```

`selectedSesis` dapat dikirim sebagai array sesi yang dipilih; jika ada, sesi tersebut disimpan langsung dan `zeroClash` diset `true`. Response memuat `rekomendasiSesi`, `totalSks`, dan pesan jumlah mata kuliah.

### POST `/jadwal/revisi`

Admin mengubah sebagian slot sesi. Body:

```json
{ "id": 12, "hari": "Rabu", "jamMulai": "09:00", "jamSelesai": "10:40", "ruang": "F4.02" }
```

`id` wajib; minimal satu dari `hari`, `jamMulai`, `jamSelesai`, `ruang` wajib. Jam format `HH:MM`; jam selesai harus lebih besar. Periode Arsip ditolak `409`; revisi pada jadwal Terpublikasi yang menimbulkan konflik ditolak `409` dan mengembalikan `totalKonflik` serta `konflik`.

Response sukses memuat `berubah`, `sesi`, `periode`, `status`, `totalKonflik`, `konflik`, `canPublish`, dan `notifikasiDibuat`.

### POST `/jadwal/publish`

Admin mempublikasikan periode. Body opsional:

```json
{ "periodeId": 1 }
```

Tanpa body, sistem memilih periode non-Arsip terbaru. Publikasi ditolak `422` jika tidak ada sesi; `409` jika hard constraint masih bentrok. Saat sukses, periode lain yang Terpublikasi diarsipkan, notifikasi dibuat, dan response memuat `periode`, `versi`, `jumlahSesi` secara implisit melalui data periode, `notifikasiDibuat`, dan `timestamp`.

---

## 5. AI Assistant

### POST `/chat`

Role apa pun, tetapi tetap membutuhkan JWT. Body:

```json
{
  "message": "Mata kuliah apa yang cocok untuk semester saya?",
  "context": {
    "nama": "Haidar",
    "nim": "20240140001",
    "angkatan": 2024,
    "semester": 5,
    "peminatan": "SE",
    "prefKelas": "B",
    "prefWaktu": "Pagi",
    "matkulDipilih": ["TI001"]
  }
}
```

`message` 2–160 karakter. Sistem menolak pola prompt injection/script tertentu dengan `400` dan `guardrailTriggered: true`. Jika Gemini key belum ada, response `503`. Jika semua model upstream gagal, response `502`.

Response sukses:

```json
{ "sukses": true, "connected": true, "data": { "reply": "..." } }
```

---

## 6. Constraint

### GET `/constraints`

Admin. Mengembalikan constraint dari legacy model:

```json
{ "sukses": true, "data": [] }
```

### GET `/constraints/`

Admin atau dosen. Mengembalikan `hardConstraints`, `softConstraints`, dan `metrics` (`bentrokDosenRuangan`, `labMatchingPercent`, `kepuasanDosenPercent`).

### POST `/constraints/hard`

Admin. Body modular:

```json
{ "id": "HC-01", "isActive": true }
```

`id`: `HC-01`, `HC-02`, `HC-03`, atau `LAB-MATCH`. Response memuat constraint yang diubah.

Legacy handler `/constraints/hard` menerima `HC-01`, `HC-02`, `HC-03` dan optional `deskripsi`.

### POST `/constraints/preferensi`

Admin/dosen. Body:

```json
{
  "dosenNama": "Nama Dosen",
  "hariOff": "Jumat",
  "alasan": "Keperluan akademik"
}
```

`hariOff`: Senin–Sabtu. Dosen hanya boleh mengubah preferensi dirinya sendiri. Response memuat `preferensi` dan jumlah notifikasi.

### DELETE `/constraints/preferensi/:id`

Admin/dosen menghapus preferensi soft constraint berdasarkan ID numerik. `404` jika tidak ditemukan.

---

## 7. Master data

### GET `/master`

Admin. Query opsional `semester` dan `peminatan`. Response memuat `summary`, `dosen`, `ruangan`, `kurikulum`, `kurikulumMahasiswa`, `peminatan`, dan `mataKuliah`.

### POST `/master`

Admin. Field `kategori` menentukan schema.

#### Dosen

```json
{
  "kategori": "dosen",
  "inisial": "ABC",
  "nidn": "1234567890",
  "nama": "Nama Dosen",
  "keahlian": "Software Engineering",
  "bebanSks": 12
}
```

#### Mata kuliah

```json
{ "kategori": "matkul", "kode": "TI001", "nama": "Pemrograman", "sks": 3, "semester": 1, "jenis": "Teori" }
```

#### Ruangan

```json
{ "kategori": "ruangan", "kode": "F4.A01", "nama": "Ruang A01", "gedung": "F4", "kapasitas": 40, "tipe": "Laboratorium" }
```

#### Mahasiswa

```json
{ "kategori": "mahasiswa", "nim": "20240140001", "nama": "Nama Mahasiswa", "semesterAktif": 5, "angkatan": 2024, "kodePeminatan": "SE" }
```

#### Periode

```json
{ "kategori": "periode", "tahunAkademik": "2026/2027", "semesterTipe": "Ganjil", "batasWaktu": "2026-12-31", "status": "Draft" }
```

Response sukses `201` dengan `{ "sukses": true, "pesan": "...", "item": {} }`. Validasi gagal `400`; mahasiswa dengan paritas semester salah `422`.

### Update/delete master

Semua endpoint berikut admin dan `:id` numerik:

- `PUT /master/dosen/:id`, `DELETE /master/dosen/:id`
- `PUT /master/matkul/:id`, `DELETE /master/matkul/:id`
- `PUT /master/ruangan/:id`, `DELETE /master/ruangan/:id`
- `PUT /master/mahasiswa/:id`, `DELETE /master/mahasiswa/:id`
- `PUT /master/periode/:id`, `DELETE /master/periode/:id`

Body update memakai field kategori terkait, seluruhnya opsional. Update mengembalikan `item`; delete mengembalikan pesan. Resource hilang menghasilkan `404`. Perubahan mahasiswa yang melanggar paritas periode menghasilkan `422`.

---

## 8. Generate dan backup

### POST `/generate`

Admin. Menjalankan AI solver. Body opsional diteruskan sebagai payload solver. Response sukses memuat `result` dengan `success`, `source`, `model`, `fallbackReason`, `message`, `totalKonflik`, `daftarKonflik`, `labMatching`, `kepuasanDosen`, `status`, `evaluasi`, `jadwal`, dan `timestamp`.

`status` bernilai `Terpublikasi` jika tanpa konflik; selain itu `Draft (Perlu Revisi)`. Error solver menghasilkan `500`.

### GET `/admin/backup-postgres`

Admin. Mengunduh SQL dump generated in-memory.

- Content-Type: `application/sql`
- Content-Disposition: `attachment; filename="jadwalin_postgres_backup_<timestamp>.sql"`
- Isi dump memakai `BEGIN; ... COMMIT;`

Endpoint ini bukan backup binary penuh database; isinya tabel/data dosen, ruangan, dan jadwal dari model aplikasi.

---

## 9. Notifikasi

Semua endpoint di bawah membutuhkan JWT.

### GET `/notifikasi/`

Query:

- `belumDibaca`: `1`, `true`, `0`, atau `false`
- `limit`: integer 1–200
- `periodeId`: integer positif

Response:

```json
{ "sukses": true, "jumlah": 1, "belumDibaca": 1, "data": [] }
```

### PUT `/notifikasi/read-all`

Menandai seluruh notifikasi milik user sebagai dibaca.

```json
{ "sukses": true, "pesan": "1 notifikasi ditandai sudah dibaca.", "jumlah": 1 }
```

### PUT `/notifikasi/:id/read`

Menandai satu notifikasi. `id` harus integer positif. `400` bila ID invalid; `404` bila notifikasi tidak ditemukan.

---

## 10. Catatan integrasi

1. Semua request JSON harus memakai `Content-Type: application/json`.
2. Jangan mengirim JWT atau API key Gemini di body dokumentasi, log, collection, atau repository.
3. Endpoint publik `/jadwal` hanya menjamin jadwal periode `Terpublikasi` untuk tamu.
4. `canPublish` hanya bermakna untuk admin dan true jika jumlah sesi lebih dari nol serta konflik hard constraint nol.
5. Revisi/publikasi memicu pencatatan notifikasi dan notifikasi Telegram bila service tersedia.
6. Kontrak response legacy dan modular belum sepenuhnya seragam; caller sebaiknya memeriksa `sukses`, `pesan`, dan field domain yang relevan.
7. Kontrak ini ditulis dari route, middleware, schema Zod, dan controller yang ada; belum diverifikasi melalui request live terhadap database aktif.

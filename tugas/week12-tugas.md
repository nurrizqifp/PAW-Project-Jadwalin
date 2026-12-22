# Tugas Week 12 — Implementasi & Pengujian Keamanan Aplikasi

---

## 1. Validasi Input Server-Side
- **Target**: `POST /api/master` (`controllers/apiController.js`) & `POST /api/auth/login` (`controllers/authController.js`)
- **Payload Pengujian** (bypass validasi HTML5 frontend langsung ke API):
  - Angka sangat besar: `{ kategori: 'ruangan', kode: 'F6.999', nama: 'Ruang Uji', tipe: 'Teori', kapasitas: 99999999 }`
  - Field wajib tidak lengkap: `{ kategori: 'dosen', inisial: 'RZ', bebanSks: 12 }` (tanpa `nama`)
  - Tipe data salah: `{ kategori: 'matkul', kode: 'TI999', nama: 'Uji Tipe', sks: 'tiga', semester: 'lima', jenis: 'Teori' }`
  - Input kosong pada login: `{}`
- **Hasil & Analisis**:
  - **Status**: **AMAN**
  - **Alasan**: Backend memvalidasi seluruh payload menggunakan schema **Zod** sebelum menyentuh database PostgreSQL/Sequelize. Seluruh input tidak valid langsung ditolak dengan status `400 Bad Request` dan pesan error spesifik, sehingga data korup tidak pernah tersimpan ke database.

### Screenshot 1 — Validasi Input Server-Side
<!-- ![Screenshot Validasi Server-Side](./screenshots/week12-validasi.png) -->

---

## 2. Sanitasi Input (*Input Sanitization*)
- **Target**: `utils/sanitize.js` (`sanitizeText`), `controllers/apiController.js`, dan `controllers/constraintController.js`
- **Payload Pengujian**:
  - `"  Rizki Ramadan  "`
  - `"<b>tes</b>"`
- **Perbandingan Sebelum & Sesudah Sanitasi**:
  - `"  Rizki Ramadan  "` → `"Rizki Ramadan"` (spasi di awal dan akhir dibersihkan)
  - `"<b>tes</b>"` → `"tes"` (tag HTML dihapus tanpa mengubah makna teks utama)
- **Hasil & Analisis**:
  - **Status**: **AMAN**
  - **Alasan**: Selain `.trim()` dari Zod, fungsi `sanitizeText()` menghapus tag markup HTML (`<[^>]*>`) dan merapikan spasi ganda pada field teks bebas seperti `alasan` preferensi dosen sebelum disimpan ke PostgreSQL.

### Screenshot 2 — Sanitasi Input
<!-- ![Screenshot Sanitasi Input](./screenshots/week12-sanitasi.png) -->

---

## 3. HTML Escaping (`<%= %>` vs `<%- %>`)
- **Payload Pengujian**:
  - `<b>apa gitu</b>`
  - `<img src=x onerror=alert(1)>`
- **Perbandingan Output EJS**:
  - **Auto-Escape (`<%= input %>`)**: menghasilkan `&lt;b&gt;apa gitu&lt;/b&gt;` dan `&lt;img src=x onerror=alert(1)&gt;`. Browser menampilkannya sebagai **teks biasa**, bukan tulisan tebal maupun elemen `<img>`.
  - **Raw HTML (`<%- input %>`)**: menghasilkan `<b>apa gitu</b>` dan `<img src=x onerror=alert(1)>` yang **diproses langsung sebagai HTML/event handler** oleh browser.
- **Hasil & Analisis**:
  - **Status**: **AMAN**
  - **Alasan**: Seluruh template EJS pada aplikasi produksi `PAW-Project-Jadwalin` menggunakan `<%= %>` untuk menampilkan data input pengguna. Penggunaan `<%- %>` hanya dipakai untuk `include(...)` dan serialisasi JSON internal.

### Screenshot 3 — HTML Escaping (`<%= %>` vs `<%- %>`)
<!-- ![Screenshot HTML Escaping](./screenshots/week12-escaping.png) -->

---

## 4. SQL Injection
- **Target**: Pencarian / filter jadwal pada `GET /api/jadwal`
- **Payload Pengujian**: `' OR '1'='1`
- **Hasil & Analisis**:
  - **Status**: **AMAN**
  - **Alasan**: Backend menggunakan Sequelize ORM dengan *parameterized query* (`Op.iLike` / bound parameters) dan pencocokan string aman. Payload `' OR '1'='1` diperlakukan sebagai teks pencarian literal (`jumlah: 0`, `data: []`), bukan perintah SQL yang mengubah logika `WHERE`.

### Screenshot 4 — SQL Injection
<!-- ![Screenshot SQL Injection](./screenshots/week12-sqli.png) -->

---

## 5. XSS (*Cross-Site Scripting*) & Content Security Policy (CSP)
- **Target**: `POST /api/constraints/preferensi` & HTTP security headers di `app.js`
- **Payload Pengujian**: `<script>alert('XSS dari ' + document.cookie)</script> Riset`
- **Hasil & Analisis**:
  - **Status**: **AMAN (Setelah Perbaikan Sanitasi & Penambahan Header CSP)**
  - **Alasan & Perbaikan**:
    1. Tag `<script>...</script>` pada field teks bebas dibersihkan oleh `sanitizeText()` di backend sebelum disimpan dan ditampilkan kembali.
    2. Seluruh output EJS memakai auto-escape `<%= %>` sehingga script tidak pernah dieksekusi browser.
    3. Cookie JWT dikonfigurasi `httpOnly: true` sehingga tidak dapat dibaca oleh `document.cookie` di JavaScript.
    4. Ditambahkan header **`Content-Security-Policy`** pada `app.js` (`object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`) melengkapi `X-Content-Type-Options: nosniff` dan `X-Frame-Options: DENY`.

### Screenshot 5 — Pengujian XSS & Security Headers
<!-- ![Screenshot XSS](./screenshots/week12-xss.png) -->

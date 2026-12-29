# Dokumentasi Refactoring Kode Sesi 1 — Week 15

## Identitas & Konteks
- **Nama / NIM:** Nur Rizqi Febriansyah Putra (`20240140056`)
- **Peran:** Refactoring Kode (Sesi 1 — *Security, Correctness & Deduplication*)
- **Repository:** https://github.com/nurrizqifp/PAW-Project-Jadwalin
- **Acuan Code Review:** [tugas/week15-tugas.md](./week15-tugas.md) (`origin/week15-code-review`, commit `6c047e1`)
- **Branch Refactoring:** `week15-refactoring` (dibuat dari `origin/week15-code-review`)
- **Tanggal:** 29 Desember 2026

---

## 1. Alasan Pemilihan Bagian Kode
Berdasarkan hasil audit pra-refactoring di `tugas/week15-tugas.md`, Sesi 1 memprioritaskan 4 temuan berisiko tinggi dengan dampak keamanan & keandalan paling besar serta risiko regresi rendah:
1. **`CR-01` (Kritis — Keamanan Auth & IDOR)**: Hardcoded fallback `JWT_SECRET`, dev role switch `?asRole=admin` tanpa flag env eksplisit, dan tidak adanya *ownership check* `req.user.refId` pada preferensi dosen.
2. **`CR-02` (Tinggi — Reflected DOM-Based XSS)**: `JadwalinUI.toast.show()` menyisipkan `${message}` langsung ke `toast.innerHTML`.
3. **`CR-03` (Tinggi — Duplikasi & Dead Code)**: Definisi ganda `exports.backupPostgres`, mount *shadowed routes* (`routes/api/jadwal.js` & `routes/api/constraints.js`) di `routes/api.js`, dan dead file `controllers/homeController.js`.
4. **`CR-04` (Tinggi — Error Handling & Validasi `:id`)**: Handler `DELETE` tanpa validasi integer positif & `try/catch`, potensi *null dereference* pada `targetDosen`, kebocoran pesan SQL mentah (`err.message`), dan `catch` kosong tanpa log.

---

## 2. Ringkasan Perubahan & Pengurangan Duplikasi
| File | Temuan | Perubahan Utama |
|---|---|---|
| `middlewares/auth.js` | `CR-01` | Tambah `resolveJwtSecret()` (*fail-fast* di `production`), ekstrak helper `attachUser()` (menghapus 4 blok duplikat), dan ekstrak `tryAttachDevRoleMock()` terkunci flag `ALLOW_DEV_ROLE_SWITCH=true`. |
| `public/js/app.js` | `CR-02` | Ganti `toast.innerHTML` + nested ternary menjadi lookup map `STYLES` dengan whitelist tipe toast dan pembuatan DOM aman memakai `textContent`. Amankan `decodeURIComponent()` dengan `try/catch`. |
| `controllers/apiController.js` | `CR-01`, `CR-03`, `CR-04` | Tambah helper `parsePositiveIntId()`, `handleDbError()`, `createDeleteHandler()`, `sqlStr()`, `sqlInt()`, dan `resolveTargetDosenForPreference()`. Refaktor 5 handler `DELETE` master, tambah validasi `:id` & error handler pada 5 `UPDATE` master, tutup IDOR & *null dereference* preferensi dosen, isi 2 `catch` kosong dengan `console.warn`, hapus duplikat pertama `exports.backupPostgres`, dan escape semua kolom SQL backup. |
| `routes/api.js` | `CR-03` | Hapus import & mount *shadowed* `jadwalRoutes` dan `constraintRoutes` (konsolidasi penuh ke controller modular dijadwalkan Sesi 2). |
| `controllers/homeController.js` | `CR-03` | Dihapus (0 referensi di seluruh repository). |
| `tests/integration/refactoringSesi1.test.js` | Verifikasi | Menambahkan 9 integration test baru untuk membuktikan perbaikan `CR-01` s/d `CR-04`. |

### Metrik Sebelum vs Sesudah
| Metrik | Sebelum (`6c047e1`) | Sesudah (`week15-refactoring`) |
|---|---|---|
| Definisi `exports.backupPostgres` di `apiController.js` | 2 definisi (1 tertimpa) | **1 definisi** (escaped via `sqlStr`/`sqlInt`) |
| Dead file `controllers/homeController.js` | Ada (43 baris) | **Dihapus (0 baris)** |
| Mount *shadowed* di `routes/api.js` | 2 mount (`/jadwal`, `/constraints`) | **0 mount *shadowed*** |
| Blok duplikat `req.user` + `res.locals.currentUser` di `auth.js` | 4 blok | **1 helper (`attachUser`)** |
| Boilerplate `DELETE` master tanpa `try/catch` & validasi `:id` | 5 handler terpisah | **1 factory (`createDeleteHandler`)** |
| Panjang `controllers/apiController.js` | 1.459 baris | 1.481 baris *(hapus duplikat `backupPostgres` & boilerplate `DELETE`, tambah helper terpusat + guard validasi/IDOR/error pada 12 endpoint)* |
| Hasil `npm test` | 11 file, 58 tests lulus | **12 file, 67 tests lulus (0 regresi)** |

---

## 3. Perbandingan Kode Sebelum vs Sesudah

### A. `middlewares/auth.js` (`CR-01` & Deduplikasi)
**Sebelum:**
```js
const JWT_SECRET = config.jwtSecret || process.env.JWT_SECRET || 'jadwalin_default_secret_key_ti_umy_2026';

// Di dalam verifyToken dan optionalAuth (duplikat 2x):
if (config.nodeEnv !== 'production' && (req.query.asRole || req.query.role)) {
  const mocked = handleDevRoleMock(req, res);
  if (mocked) {
    req.user = mocked;
    if (res.locals) res.locals.currentUser = mocked;
    return next();
  }
}
```
**Sesudah:**
```js
function resolveJwtSecret() {
  const secret = String(config.jwtSecret || process.env.JWT_SECRET || '').trim();
  const isPlaceholder = !secret || /^change_this/i.test(secret);
  if (config.nodeEnv === 'production' && isPlaceholder) {
    throw new Error('JWT_SECRET wajib dikonfigurasi pada environment production.');
  }
  return secret || DEV_FALLBACK_SECRET;
}

function attachUser(req, res, user) {
  req.user = user;
  if (res.locals) res.locals.currentUser = user;
}

function tryAttachDevRoleMock(req, res) {
  if (config.nodeEnv === 'production' || process.env.ALLOW_DEV_ROLE_SWITCH !== 'true') {
    return false;
  }
  if (!req.query || (!req.query.asRole && !req.query.role)) return false;
  const mocked = handleDevRoleMock(req, res);
  if (!mocked) return false;
  attachUser(req, res, mocked);
  return true;
}
```

### B. `public/js/app.js` (`CR-02` — DOM-Based XSS Toast)
**Sebelum:**
```js
toast.innerHTML = `
  <i class="ph ${iconName} text-base shrink-0"></i>
  <span class="flex-1 leading-normal">${message}</span>
  <button type="button" aria-label="Tutup" ...><i class="ph ph-x text-sm"></i></button>
`;
```
**Sesudah:**
```js
const safeType = Object.prototype.hasOwnProperty.call(this.STYLES, type) ? type : 'success';
const style = this.STYLES[safeType];
const textSpan = document.createElement('span');
textSpan.className = 'flex-1 leading-normal';
textSpan.textContent = String(message ?? '');
// ...appendChild(icon), appendChild(textSpan), appendChild(closeBtn)
```

### C. `controllers/apiController.js` (`CR-03` & `CR-04` — Factory DELETE & Anti-IDOR)
**Sebelum:**
```js
exports.deleteMatkul = async (req, res) => {
  const id = Number(req.params.id);
  const deleted = await db.MataKuliah.destroy({ where: { id } });
  if (!deleted) return res.status(404).json({ sukses: false, pesan: `Mata kuliah ID ${id} tidak ditemukan.` });
  return res.json({ sukses: true, pesan: `Mata kuliah ID ${id} berhasil dihapus.` });
};
```
**Sesudah:**
```js
function createDeleteHandler({ model, label, afterDelete }) {
  return async (req, res) => {
    const id = parsePositiveIntId(req.params.id);
    if (!id) return res.status(400).json({ sukses: false, pesan: 'Parameter ID tidak valid.' });
    try {
      const deleted = await model.destroy({ where: { id } });
      if (!deleted) return res.status(404).json({ sukses: false, pesan: `${label} ID ${id} tidak ditemukan.` });
      if (typeof afterDelete === 'function') afterDelete(id);
      return res.json({ sukses: true, pesan: `${label} ID ${id} berhasil dihapus.` });
    } catch (err) {
      return handleDbError(res, err, `Gagal menghapus ${label.toLowerCase()}.`);
    }
  };
}

exports.deleteMatkul = createDeleteHandler({ model: db.MataKuliah, label: 'Mata kuliah' });
```

### D. `controllers/apiController.js` (`CR-01` & `CR-04` — Anti-IDOR & Null Guard Preferensi Dosen)
**Sebelum:**
```js
exports.deletePreferensiDosen = async (req, res) => {
  const id = Number(req.params.id);
  const deleted = await db.ConstraintSoft.destroy({ where: { id } });
  if (!deleted) return res.status(404).json({ sukses: false, pesan: `Preferensi ID ${id} tidak ditemukan.` });
  return res.json({ sukses: true, pesan: `Preferensi ID ${id} berhasil dihapus.` });
};
```
**Sesudah:**
```js
exports.deletePreferensiDosen = async (req, res) => {
  const id = parsePositiveIntId(req.params.id);
  if (!id) return res.status(400).json({ sukses: false, pesan: 'Parameter ID preferensi tidak valid.' });
  try {
    const row = await db.ConstraintSoft.findByPk(id);
    if (!row) return res.status(404).json({ sukses: false, pesan: `Preferensi ID ${id} tidak ditemukan.` });
    if (req.user?.role === 'dosen' && Number(row.dosen_id) !== Number(req.user.refId)) {
      return res.status(403).json({ sukses: false, pesan: 'Dosen hanya dapat menghapus preferensi miliknya sendiri.' });
    }
    await row.destroy();
    return res.json({ sukses: true, pesan: `Preferensi ID ${id} berhasil dihapus.` });
  } catch (err) {
    return handleDbError(res, err, 'Gagal menghapus preferensi dosen.');
  }
};
```

### E. `routes/api.js` (`CR-03` — Hapus Shadowed Route Mounts)
**Sebelum:**
```js
const jadwalRoutes = require('./api/jadwal');
const constraintRoutes = require('./api/constraints');
const notifikasiRoutes = require('./api/notifikasi');
// ...
router.use('/jadwal', jadwalRoutes);
router.use('/constraints', constraintRoutes);
router.use('/notifikasi', notifikasiRoutes);
```
**Sesudah:**
```js
// Sub-Routes Modular (jadwal & constraints dikonsolidasikan penuh pada Sesi 2)
const notifikasiRoutes = require('./api/notifikasi');
// ...
router.use('/notifikasi', notifikasiRoutes);
```

---

## 4. Bukti Verifikasi (Fitur Lama Tetap Berjalan Normal)
Perintah verifikasi: `npm test` (Vitest v5.1.1 + Supertest)
- **Test Files:** `12 passed (12)`
- **Tests:** `67 passed (67)`
  - Seluruh **58 test lama** tetap lulus tanpa satu pun regresi (`auth`, `rbac`, `aiSolverService`, `notifikasiService`, `botCommands`, `telegramService`, `jadwal`, `constraintsAndGenerate`, `security`).
  - Seluruh **9 test baru** di `tests/integration/refactoringSesi1.test.js` lulus (verifikasi `ALLOW_DEV_ROLE_SWITCH`, anti-IDOR POST/DELETE preferensi, XSS toast `textContent`, validasi `:id`, error FK `409`, null guard `404`, dan backup SQL).
- **Cek Struktural:**
  - `exports.backupPostgres` di `controllers/apiController.js`: `1` definisi
  - `controllers/homeController.js`: `False` (telah dihapus)

### Slot Screenshot Bukti Praktikum
1. **Screenshot `git diff --stat` / perbandingan kode:**
   <!-- ![Diff Stat Refactoring Sesi 1](./screenshots/week15-ref1-diff.png) -->
2. **Screenshot hasil `npm test` (12/12 files, 67/67 tests passed):**
   <!-- ![Hasil npm test Refactoring Sesi 1](./screenshots/week15-ref1-test.png) -->

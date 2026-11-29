# Tugas Week 11 — Unit Testing, Integration Testing & Code Coverage

**Nama**: Nur Rizqi Febriansyah Putra  
**NIM**: 20240140056  
**Project**: PAW-Project-Jadwalin (Sistem Penjadwalan Perkuliahan TI UMY)  
**Test Runner**: Vitest v5.1.1 + Supertest + `@vitest/coverage-v8`

---

## Ringkasan Pengujian
- **Unit Testing (`npm run test:unit`)**: 5 test files, **26 test cases passed** (menguji `aiSolverService`, `notifikasiService`, `auth` middleware, `rbac` middleware, dan `authController`).
- **Integration Testing (`npm run test:integration`)**: 3 test files, **13 test cases passed** (menguji endpoint `/api/auth/*`, `/api/status`, `/api/jadwal/*`, `/api/constraints`, dan `/api/generate`).
- **Total Keseluruhan (`npx vitest run --coverage`)**: **8 test files, 39 test cases passed**.
- **Code Coverage (`All files`)**:
  - **Statements**: `73.21%`
  - **Branches**: `60.28%`
  - **Functions**: `72.83%`
  - **Lines**: `74.79%`

---

## Screenshot 1 — Unit Testing (`npm run test:unit`)


---

## Screenshot 2 — Integration Testing (`npm run test:integration`)


---

## Screenshot 3 — Code Coverage (`npx vitest run --coverage`)

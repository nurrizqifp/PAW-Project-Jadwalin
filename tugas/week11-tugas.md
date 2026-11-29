# Tugas Week 11 — Unit Testing, Integration Testing & Code Coverage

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
<img width="1758" height="891" alt="image" src="https://github.com/user-attachments/assets/58178e15-8224-4c9e-b8e5-0de093aeb1a4" />

---

## Screenshot 2 — Integration Testing (`npm run test:integration`)
<img width="1022" height="665" alt="image" src="https://github.com/user-attachments/assets/af4afd1c-c4aa-4204-aa27-c37757c8586d" />

---

## Screenshot 3 — Code Coverage (`npx vitest run --coverage`)
<img width="1014" height="1079" alt="image" src="https://github.com/user-attachments/assets/e21dae0e-c62c-4488-b2d0-104bb60d4134" />

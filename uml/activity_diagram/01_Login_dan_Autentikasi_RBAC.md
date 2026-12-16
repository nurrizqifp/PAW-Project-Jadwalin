# Activity Diagram 01 — Login & Autentikasi JWT + RBAC

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph L1["Pengguna"]
    S((" "))
    A1(["Buka halaman /login & isi username + kata sandi"])
    A2(["Tekan tombol Masuk"])
    A5(["Tampilkan pesan kesalahan 401"])
    A8(["Tampilkan Dashboard sesuai peran pengguna"])
    E(((" ")))
  end

  subgraph L2["Sistem Express (Auth & RBAC)"]
    A3(["Validasi format input POST /api/auth/login"])
    D1{"Akun ada & bcrypt cocok?"}
    A6(["Buat token JWT (7 hari) & set Cookie HttpOnly"])
    A7(["Verifikasi role RBAC (admin / dosen / mahasiswa)"])
  end

  subgraph L3["Database PostgreSQL"]
    A4(["Cari akun di tabel users berdasarkan username"])
  end

  S --> A1 --> A2 --> A3 --> A4 --> D1
  D1 -->|"[Tidak]"| A5 --> A1
  D1 -->|"[Ya]"| A6 --> A7 --> A8 --> E

  style S fill:#000000,stroke:#000000
  style E fill:#000000,stroke:#000000,stroke-width:3px
```

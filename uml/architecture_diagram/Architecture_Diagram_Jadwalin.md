# Architecture Diagram — Sistem Penjadwalan Kuliah Cerdas (Jadwalin)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph T1["1. Client Tier (Web Browser)"]
    C_Pub["Publik / Tamu<br/>Beranda, Jadwal Publik, Info Sistem, Login"]
    C_Mhs["Mahasiswa<br/>Dashboard, Jadwal Kuliah, Pra-KRS, Notifikasi"]
    C_Dsn["Dosen<br/>Dashboard, Jadwal Mengajar, Preferensi"]
    C_Adm["Admin Akademik<br/>Data Master, Constraints, Generate AI, Publikasi"]
  end

  subgraph T2["2. Application Server Tier (Node.js + Express.js v5 MVC)"]
    MW["Express Global Middleware & Security Pipeline<br/>Security Headers (CSP, DENY, nosniff) | JSON/URL Parser (16kb) | Cookie Parser | Logger | JWT & RBAC"]
    Web["Web Router & EJS Views<br/>routes/web.js + Tailwind CSS<br/>SSR Views (public, auth, mahasiswa, dosen, admin)"]
    Ctrl["MVC Controllers & Validation<br/>public, auth, mahasiswa, dosen, admin, api, jadwal<br/>Validasi Skema Zod v4 & Sanitize"]
    Api["REST API Router (/api/*)<br/>routes/api.js + Modular Sub-Routes<br/>(/auth, /jadwal, /constraints, /notifikasi)"]
    AI["AI Solver Service (aiSolverService.js)<br/>buildSolverPayload() & buildPrompt()<br/>Validasi Hard/Soft Constraint & Zod<br/>solveDeterministicFallback()"]
    Notif["Notifikasi Service (notifikasiService.js)<br/>catatPerubahanSlot() & catatPublikasi()<br/>Broadcast Per-Penerima & Status Baca"]
    ORM["Data Access Layer (Sequelize ORM v6)<br/>13 Model Relasional + Memory Fallback"]
  end

  subgraph T3["3. Data, Storage & External Services Tier"]
    Gemini["Google Gemini API (External HTTPS)<br/>generativelanguage.googleapis.com/v1beta<br/>Generasi Jadwal Cerdas (JSON, timeout 45s)"]
    FS["File System Storage (Local)<br/>logs/logger.md (HTTP Log)<br/>public/ Assets & Export Backup SQL"]
    PG[("PostgreSQL Database (jadwalin_db)<br/>13 Tabel Relasional + Transaksi ACID<br/>Dataset Riil TI UMY (Gedung F4 & F6)")]
  end

  C_Pub <-->|"HTTPS"| MW
  C_Mhs <-->|"HTTPS + JWT"| MW
  C_Dsn <-->|"HTTPS + JWT"| MW
  C_Adm <-->|"HTTPS + JWT"| MW

  MW -->|"Web Routes"| Web
  MW -->|"API Routes"| Api
  Web <--> Ctrl
  Api <--> Ctrl

  Ctrl -->|"Generate Jadwal"| AI
  Ctrl -->|"Catat & Baca"| Notif
  Ctrl -->|"CRUD / Query"| ORM
  Notif --> ORM

  AI <-->|"HTTPS POST (JSON)"| Gemini
  MW -. "Log HTTP & Backup" .-> FS
  ORM <-->|"SQL / TCP 5432"| PG
```

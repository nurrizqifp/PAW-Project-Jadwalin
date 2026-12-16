# Component Diagram — Sistem Penjadwalan Kuliah Cerdas (Jadwalin)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph SYS["«system» Aplikasi Web Jadwalin"]
    Views["«component» Presentation & Views (EJS)<br/>views/public, auth, mahasiswa, dosen, admin<br/>Static Assets (public/ + Tailwind)"]
    Router["«component» Express Router & App Entry<br/>app.js, routes/index.js, web.js, api.js<br/>Sub-Routes: auth, jadwal, constraints, notifikasi"]
    MW["«component» Security & Logger Middleware<br/>middlewares/auth.js (JWT Cookie/Bearer)<br/>middlewares/rbac.js & logger.js"]

    CtrlWeb["«component» Portal & Auth Controllers<br/>public, auth, mahasiswa, dosen, admin, home<br/>baseDataHelper.js"]
    CtrlApi["«component» API & Domain Controllers<br/>apiController, jadwalController<br/>constraintController, notifikasiController"]
    Utils["«component» Validation & Utilities<br/>Zod v4 Schema Validation, helpers & sanitize<br/>bcryptjs Hashing & config/"]

    AI["«component» AI Solver Service<br/>services/aiSolverService.js<br/>buildSolverPayload, callGeminiApi<br/>validateGeneratedSchedule, Fallback"]
    Notif["«component» Notifikasi Service<br/>services/notifikasiService.js<br/>catatPerubahanSlot, catatPublikasi<br/>daftarUntukPengguna, tandaiDibaca"]
    ORM["«component» Sequelize ORM & Models<br/>models/index.js + 13 Entity Models<br/>Fallback: master/jadwal/constraintModel.js"]
  end

  Gemini["«external service» Google Gemini API<br/>REST API v1beta (HTTPS/JSON)<br/>Generasi Jadwal Kuliah Otomatis"]
  Logs["«artifact» Log & Backup Storage<br/>logs/logger.md (Request Audit Log)<br/>Backup Dump PostgreSQL"]
  PG[("«database» PostgreSQL (jadwalin_db)<br/>13 Tabel Relasional + Foreign Keys<br/>Migrations & Seeders (TCP 5432)")]

  Router -. "«render»" .-> Views
  Router -. "«use»" .-> MW
  Router -. "«dispatch web»" .-> CtrlWeb
  Router -. "«dispatch api»" .-> CtrlApi
  CtrlWeb -. "«render EJS»" .-> Views
  CtrlApi -. "«validate»" .-> Utils
  CtrlApi -. "«invoke solver»" .-> AI
  CtrlApi -. "«notify»" .-> Notif
  CtrlApi -. "«CRUD»" .-> ORM
  Utils -. "«config»" .-> ORM
  Notif -. "«persist»" .-> ORM

  AI -. "«HTTPS JSON»" .-> Gemini
  MW -. "«write logs»" .-> Logs
  ORM -. "«SQL / pg»" .-> PG
```

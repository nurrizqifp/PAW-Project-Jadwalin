# Sequence Diagram 02 — Generate Jadwal Otomatis (AI Solver Gemini & Fallback)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
sequenceDiagram
  autonumber
  participant Admin as Browser (Admin Akademik)
  participant Router as ApiRouter (JWT + RBAC)
  participant Ctrl as ApiController
  participant AI as AiSolverService
  participant Gemini as Google Gemini API (v1beta)
  participant DB as Sequelize ORM & PostgreSQL

  Admin->>+Router: POST /api/generate (periodeId, options)
  Router->>+Ctrl: verifyToken + authorizeRole(admin) -> generate()
  deactivate Router

  Ctrl->>+DB: Ambil Data Master, Hard & Soft Constraints
  DB-->>-Ctrl: masterData, constraints

  Ctrl->>+AI: generateSchedule(payload)
  AI->>AI: buildSolverPayload() & buildPrompt()
  AI->>+Gemini: HTTPS POST generateContent(prompt)
  Gemini-->>-AI: JSON jadwal kandidat / timeout error

  alt Gemini API Sukses & Valid Zod
    AI->>AI: geminiOutputSchema.parse() & validateGeneratedSchedule()
  else API Gagal / Tidak Valid
    AI->>AI: solveDeterministicFallback(payload)
  end

  AI-->>-Ctrl: hasilJadwal + evaluasi + konflikList

  Ctrl->>+DB: Simpan JadwalSesi, JadwalDosen, KonflikLog (Draft)
  DB-->>-Ctrl: commit transaksi sukses

  Ctrl-->>-Admin: 200 OK (jadwal Draft, metrik konflik & preferensi)
```

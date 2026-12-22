# Activity Diagram 05 — Generate Jadwal Otomatis (AI Solver Gemini)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph L1["Admin Akademik"]
    S((" "))
    A1(["Buka /admin/generate & klik Generate Jadwal"])
    A9(["Tampilkan hasil Draft Jadwal & ringkasan metrik"])
    E(((" ")))
  end

  subgraph L2["Sistem & AiSolverService"]
    A2(["Kumpulkan payload Data Master & Constraints"])
    A4(["Bangun prompt & kirim request ke Gemini API"])
    D1{"Respon valid skema Zod?"}
    A6(["Jalankan solveDeterministicFallback()"])
    A7(["Validasi Hard/Soft Constraint & hitung metrik konflik"])
  end

  subgraph L3["Google Gemini API"]
    A5(["Proses generasi jadwal JSON (timeout 45s)"])
  end

  subgraph L4["Database PostgreSQL"]
    A3(["Baca tabel master, constraint_hards & constraint_softs"])
    A8(["Simpan jadwal_sesis, jadwal_dosens & konflik_logs (Draft)"])
  end

  S --> A1 --> A2 --> A3 --> A4 --> A5 --> D1
  D1 -->|"[Tidak]"| A6 --> A7
  D1 -->|"[Ya]"| A7
  A7 --> A8 --> A9 --> E

  style S fill:#000000,stroke:#000000
  style E fill:#000000,stroke:#000000,stroke-width:3px
```

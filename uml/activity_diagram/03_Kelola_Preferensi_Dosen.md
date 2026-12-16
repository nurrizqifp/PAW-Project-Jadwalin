# Activity Diagram 03 — Kelola Preferensi Waktu Mengajar Dosen

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph L1["Dosen"]
    S((" "))
    A1(["Buka halaman /dosen/preferensi"])
    A2(["Isi Hari Off, Preferensi Waktu & Alasan"])
    A4(["Tampilkan peringatan input tidak valid"])
    A7(["Tampilkan status preferensi tersimpan"])
    E(((" ")))
  end

  subgraph L2["Sistem & ConstraintController"]
    A3(["Validasi JWT, role dosen & input form"])
    D1{"Input preferensi valid?"}
  end

  subgraph L3["Database & NotifikasiService"]
    A5(["Simpan / perbarui tabel constraint_softs"])
    A6(["Catat notifikasi preferensi baru untuk Admin"])
  end

  S --> A1 --> A2 --> A3 --> D1
  D1 -->|"[Tidak]"| A4 --> A2
  D1 -->|"[Ya]"| A5 --> A6 --> A7 --> E

  style S fill:#000000,stroke:#000000
  style E fill:#000000,stroke:#000000,stroke-width:3px
```

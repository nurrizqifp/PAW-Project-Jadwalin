# Activity Diagram 06 — Revisi Slot, Publikasi Jadwal & Notifikasi

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph L1["Admin Akademik"]
    S((" "))
    A1(["Buka /admin/jadwal & tinjau daftar sesi + konflik"])
    D1{"Perlu revisi slot sesi?"}
    A4(["Tekan tombol Publikasikan Jadwal"])
    A5(["Tampilkan peringatan: selesaikan konflik terlebih dahulu"])
    A8(["Tampilkan status jadwal resmi terpublikasi"])
    E(((" ")))
  end

  subgraph L2["JadwalController & NotifikasiService"]
    A2(["Proses POST /api/jadwal/revisi & hitung ulang konflik"])
    D2{"Total konflik Hard = 0?"}
    A7(["Broadcast notifikasi publikasi ke Admin, Dosen & Mahasiswa"])
  end

  subgraph L3["Database PostgreSQL"]
    A3(["Update jadwal_sesis, konflik_logs & catat notifikasi"])
    A6(["Update status periode = Terpublikasi & published_at"])
  end

  S --> A1 --> D1
  D1 -->|"[Ya]"| A2 --> A3 --> A4
  D1 -->|"[Tidak]"| A4
  A4 --> D2
  D2 -->|"[Tidak]"| A5 --> A1
  D2 -->|"[Ya]"| A6 --> A7 --> A8 --> E

  style S fill:#000000,stroke:#000000
  style E fill:#000000,stroke:#000000,stroke-width:3px
```

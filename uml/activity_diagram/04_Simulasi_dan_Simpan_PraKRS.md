# Activity Diagram 04 — Simulasi Rekomendasi & Simpan Pra-KRS

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph L1["Mahasiswa"]
    S((" "))
    A1(["Buka /mahasiswa/prakrs & pilih Semester, Peminatan, Kelas"])
    A5(["Tinjau hasil simulasi jadwal Pra-KRS"])
    D1{"Simpan rencana Pra-KRS?"}
    A8(["Tampilkan konfirmasi Pra-KRS tersimpan"])
    E(((" ")))
  end

  subgraph L2["Sistem (ApiController)"]
    A2(["Terima POST /api/jadwal/prakrs"])
    A4(["Susun rekomendasi sesi bebas bentrok & hitung total SKS"])
    A6(["Proses POST /api/jadwal/prakrs/simpan"])
  end

  subgraph L3["Database PostgreSQL"]
    A3(["Ambil jadwal_sesis pada periode aktif"])
    A7(["Upsert data ke tabel mahasiswa_prakrs"])
  end

  S --> A1 --> A2 --> A3 --> A4 --> A5 --> D1
  D1 -->|"[Ya]"| A6 --> A7 --> A8 --> E
  D1 -->|"[Tidak]"| E

  style S fill:#000000,stroke:#000000
  style E fill:#000000,stroke:#000000,stroke-width:3px
```

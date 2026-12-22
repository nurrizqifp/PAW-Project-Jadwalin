# Activity Diagram 02 — Kelola Data Master Akademik (Admin)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart TB
  subgraph L1["Admin Akademik"]
    S((" "))
    A1(["Pilih menu Data Master (Dosen / MK / Ruang / Mhs / Periode)"])
    A3(["Pilih aksi (Tambah / Ubah / Hapus) & kirim form"])
    A5(["Tampilkan pesan error validasi (400 / 409)"])
    A8(["Perbarui tabel Data Master di layar"])
    E(((" ")))
  end

  subgraph L2["Sistem Jadwalin (ApiController)"]
    A4(["Verifikasi JWT, RBAC admin & validasi skema Zod"])
    D1{"Input valid & tidak duplikat?"}
    A7(["Kirim response 200 OK beserta data terbaru"])
  end

  subgraph L3["Database PostgreSQL"]
    A2(["Ambil daftar data master terkini"])
    A6(["Eksekusi INSERT / UPDATE / DELETE & sinkron sequence"])
  end

  S --> A1 --> A2 --> A3 --> A4 --> D1
  D1 -->|"[Tidak]"| A5 --> A3
  D1 -->|"[Ya]"| A6 --> A7 --> A8 --> E

  style S fill:#000000,stroke:#000000
  style E fill:#000000,stroke:#000000,stroke-width:3px
```

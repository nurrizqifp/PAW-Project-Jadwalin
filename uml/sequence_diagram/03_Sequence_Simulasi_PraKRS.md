# Sequence Diagram 03 — Simulasi Rekomendasi & Simpan Pra-KRS Mahasiswa

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
sequenceDiagram
  autonumber
  participant Mhs as Browser (Mahasiswa)
  participant Router as ApiRouter (JWT + RBAC)
  participant Ctrl as ApiController
  participant Jadwal as JadwalSesi & PeriodeJadwal
  participant Prakrs as MahasiswaPrakrs (PostgreSQL)

  Mhs->>+Router: POST /api/jadwal/prakrs (semester, peminatan, prefKelas)
  Router->>+Ctrl: authorizeRole(mahasiswa, admin) -> rekomendasiPrakrs()
  deactivate Router

  Ctrl->>+Jadwal: findAll(periode aktif, semester & peminatan)
  Jadwal-->>-Ctrl: daftar sesi tersedia

  Ctrl->>Ctrl: Filter bentrok waktu & hitung total SKS
  Ctrl-->>Mhs: 200 OK (rekomendasi sesi tanpa bentrok)

  opt Mahasiswa Menekan Tombol Simpan Pra-KRS
    Mhs->>+Router: POST /api/jadwal/prakrs/simpan (kelasPerMatkul, sesi)
    Router->>Ctrl: simpanPrakrs(req, res)
    deactivate Router
    Ctrl->>+Prakrs: upsert(nim, semester, kode_peminatan, rekomendasi_sesi)
    Prakrs-->>-Ctrl: record tersimpan
    Ctrl-->>Mhs: 200 OK (Rencana Pra-KRS berhasil disimpan)
  end
  deactivate Ctrl
```

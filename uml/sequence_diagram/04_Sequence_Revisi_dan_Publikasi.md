# Sequence Diagram 04 — Revisi Slot, Publikasi Jadwal & Broadcast Notifikasi

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
sequenceDiagram
  autonumber
  participant Admin as Browser (Admin Akademik)
  participant Router as JadwalRouter (JWT + RBAC)
  participant Ctrl as JadwalController
  participant Notif as NotifikasiService
  participant DB as PostgreSQL (Sequelize Tx)

  Admin->>+Router: POST /api/jadwal/revisi (sesiId, hari, jam, ruang)
  Router->>+Ctrl: authorizeRole(admin) -> revisi()
  deactivate Router

  Ctrl->>+DB: Update JadwalSesi & sinkronKonflikLog()
  DB-->>-Ctrl: sesi diperbarui (0 konflik)

  Ctrl->>+Notif: catatPerubahanSlot(periode, sesi, lama, baru)
  Notif->>DB: bulkCreate(notifikasis) untuk Admin/Dosen/Mhs
  deactivate Notif
  Ctrl-->>Admin: 200 OK (Revisi berhasil disimpan)

  opt Admin Mempublikasikan Jadwal (0 Konflik Hard Constraint)
    Admin->>+Router: POST /api/jadwal/publish (periodeId)
    Router->>Ctrl: publish(req, res)
    deactivate Router
    Ctrl->>DB: Cek total konflik == 0 & Update status = Terpublikasi
    Ctrl->>+Notif: catatPublikasi(periode, versi, jumlahSesi)
    Notif->>DB: bulkCreate(notifikasis) ke Admin, Dosen & Semua Mhs
    deactivate Notif
    Ctrl-->>Admin: 200 OK (Jadwal resmi terpublikasi)
  end
  deactivate Ctrl
```

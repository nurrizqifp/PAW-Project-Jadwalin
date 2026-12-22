# Use Case Diagram — Sistem Penjadwalan Kuliah Cerdas (Jadwalin)

Seluruh *use case* utama pada sistem **Jadwalin (TI UMY)** memiliki relasi `«include»` ke **`Login & Verifikasi JWT`**.

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
flowchart LR
  Publik(["Aktor: Publik / Tamu"])
  Mhs(["Aktor: Mahasiswa"])
  Dosen(["Aktor: Dosen"])
  Admin(["Aktor: Admin Akademik"])

  subgraph SYS["Sistem Jadwalin (TI UMY)"]
    direction LR
    subgraph COL_L["Akses Publik, Mahasiswa & Dosen"]
      direction TB
      UC_Beranda(["Lihat Beranda & Info Sistem"])
      UC_JadwalPub(["Lihat Jadwal Publik (Terpublikasi)"])
      UC_MhsJadwal(["Lihat Dashboard & Jadwal Kuliah"])
      UC_Prakrs(["Simulasi & Simpan Rencana Pra-KRS"])
      UC_Chat(["Gunakan AI Chat Assistant"])
      UC_Notif(["Lihat & Tandai Notifikasi"])
      UC_Profil(["Kelola Profil & Kata Sandi"])
      UC_DsnJadwal(["Lihat Dashboard & Jadwal Mengajar"])
      UC_DsnPref(["Kelola Preferensi Waktu (Soft Constraint)"])
    end

    subgraph COL_C["Pusat Autentikasi"]
      direction TB
      UC_Login(["Login & Verifikasi JWT"])
      UC_Forgot(["Reset / Lupa Kata Sandi"])
    end

    subgraph COL_R["Akses Admin Akademik"]
      direction TB
      UC_Master(["Kelola Data Master (Dosen, MK, Ruang, Mhs, Periode)"])
      UC_Constraint(["Kelola Hard & Soft Constraint Jadwal"])
      UC_Generate(["Generate Jadwal Otomatis (AI Solver Gemini)"])
      UC_Fallback(["Fallback Solver Deterministik"])
      UC_Revisi(["Revisi Slot & Deteksi Konflik Jadwal"])
      UC_Publish(["Publikasi Jadwal & Broadcast Notifikasi"])
      UC_Backup(["Backup Database PostgreSQL"])
    end
  end

  %% Asosiasi Aktor
  Publik --- UC_Beranda
  Publik --- UC_JadwalPub

  Mhs --- UC_MhsJadwal
  Mhs --- UC_Prakrs
  Mhs --- UC_Chat
  Mhs --- UC_Notif
  Mhs --- UC_Profil

  Dosen --- UC_Chat
  Dosen --- UC_Notif
  Dosen --- UC_Profil
  Dosen --- UC_DsnJadwal
  Dosen --- UC_DsnPref

  UC_Master --- Admin
  UC_Constraint --- Admin
  UC_Generate --- Admin
  UC_Revisi --- Admin
  UC_Publish --- Admin
  UC_Backup --- Admin

  %% Seluruh Use Case Utama «include» Login & Verifikasi JWT
  UC_Beranda -. "«include»" .-> UC_Login
  UC_JadwalPub -. "«include»" .-> UC_Login
  UC_MhsJadwal -. "«include»" .-> UC_Login
  UC_Prakrs -. "«include»" .-> UC_Login
  UC_Chat -. "«include»" .-> UC_Login
  UC_Notif -. "«include»" .-> UC_Login
  UC_Profil -. "«include»" .-> UC_Login
  UC_DsnJadwal -. "«include»" .-> UC_Login
  UC_DsnPref -. "«include»" .-> UC_Login

  UC_Master -. "«include»" .-> UC_Login
  UC_Constraint -. "«include»" .-> UC_Login
  UC_Generate -. "«include»" .-> UC_Login
  UC_Revisi -. "«include»" .-> UC_Login
  UC_Publish -. "«include»" .-> UC_Login
  UC_Backup -. "«include»" .-> UC_Login

  %% Relasi «extend» & «include» Internal
  UC_Forgot -. "«extend»" .-> UC_Login
  UC_Fallback -. "«extend»" .-> UC_Generate
  UC_Generate -. "«include»" .-> UC_Constraint
  UC_Publish -. "«include»" .-> UC_Revisi

  style UC_Login fill:#F2F2F2,stroke:#000000,stroke-width:2.5px
```

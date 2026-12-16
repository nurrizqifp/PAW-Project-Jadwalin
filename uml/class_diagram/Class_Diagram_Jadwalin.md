# Class Diagram — Model Domain Sistem Jadwalin (Sequelize ORM)

```mermaid
%%{init: {'theme': 'neutral', 'themeVariables': {'fontFamily': 'Arial', 'primaryColor': '#FFFFFF', 'primaryTextColor': '#000000', 'primaryBorderColor': '#000000', 'lineColor': '#000000', 'secondaryColor': '#F2F2F2', 'tertiaryColor': '#FFFFFF'}}}%%
classDiagram
  class User {
    +INTEGER id PK
    +STRING username UQ
    +STRING password_hash
    +STRING role
    +INTEGER ref_id FK
    +validPassword(pwd) Boolean
    #hashPasswordHook() void
  }

  class Mahasiswa {
    +INTEGER id PK
    +STRING nim UQ
    +STRING nama
    +INTEGER angkatan
    +INTEGER semester_aktif
    +STRING kode_peminatan
  }

  class MahasiswaPrakrs {
    +INTEGER id PK
    +INTEGER mahasiswa_id FK
    +STRING nim UQ
    +INTEGER semester
    +STRING kode_peminatan
    +STRING pref_kelas
    +JSONB kelas_per_matkul
    +JSONB rekomendasi_sesi
    +INTEGER total_sks
  }

  class Dosen {
    +INTEGER id PK
    +STRING inisial UQ
    +STRING nidn
    +STRING nama
    +STRING keahlian
    +INTEGER beban_sks_max
  }

  class ConstraintSoft {
    +INTEGER id PK
    +INTEGER dosen_id FK
    +STRING hari_off
    +STRING preferensi_waktu
    +TEXT alasan
    +BOOLEAN is_accommodated
  }

  class ConstraintHard {
    +INTEGER id PK
    +STRING kode UQ
    +STRING nama
    +TEXT deskripsi
    +BOOLEAN is_active
  }

  class MataKuliah {
    +INTEGER id PK
    +STRING kode UQ
    +STRING nama
    +INTEGER sks
    +INTEGER semester
    +STRING kategori
    +STRING jenis
    +STRING kode_peminatan
    +STRING semester_penawaran
  }

  class Ruangan {
    +INTEGER id PK
    +STRING kode UQ
    +STRING nama
    +STRING gedung
    +STRING tipe
    +INTEGER kapasitas
  }

  class PeriodeJadwal {
    +INTEGER id PK
    +STRING nama
    +STRING tahun_akademik
    +STRING semester_tipe
    +STRING status
    +DATE generated_at
    +DATE published_at
    +STRING generated_by
  }

  class JadwalSesi {
    +INTEGER id PK
    +INTEGER periode_id FK
    +INTEGER mata_kuliah_id FK
    +INTEGER ruangan_id FK
    +STRING hari
    +STRING jam_mulai
    +STRING jam_selesai
    +STRING kelas
    +BOOLEAN is_pilihan
    +BOOLEAN is_lab_valid
    +BOOLEAN melewati_istirahat
  }

  class JadwalDosen {
    +INTEGER id PK
    +INTEGER jadwal_sesi_id FK
    +INTEGER dosen_id FK
    +BOOLEAN is_team_teaching
  }

  class Notifikasi {
    +INTEGER id PK
    +INTEGER periode_id FK
    +STRING target_role
    +INTEGER target_ref_id
    +STRING judul
    +TEXT isi
    +BOOLEAN is_read
  }

  class KonflikLog {
    +INTEGER id PK
    +INTEGER periode_id FK
    +STRING tipe
    +STRING kode_constraint
    +TEXT deskripsi
    +TEXT saran_perbaikan
    +BOOLEAN is_resolved
  }

  class AiSolverService {
    <<service>>
    +Array DEFAULT_SLOT_WAKTU
    +buildSolverPayload(opt) Object
    +buildPrompt(payload) String
    +callGeminiApi(prompt) JSON
    +validateGeneratedSchedule() Object
    +solveDeterministicFallback() Array
    +generateSchedule(opt) Object
  }

  class NotifikasiService {
    <<service>>
    +catatPerubahanSlot(ctx) int
    +catatPublikasi(ctx) int
    +catatPreferensi(ctx) int
    +daftarUntukPengguna(u) Array
    +tandaiDibaca(id) Boolean
    +tandaiSemuaDibaca(u) int
  }

  Mahasiswa "1" -- "0..1" MahasiswaPrakrs
  User "0..1" -- "0..1" Mahasiswa
  User "0..1" -- "0..1" Dosen
  Dosen "1" -- "0..*" ConstraintSoft
  Dosen "1" -- "0..*" JadwalDosen : mengajar
  MataKuliah "1" -- "0..*" JadwalSesi
  Ruangan "1" -- "0..*" JadwalSesi : menempati
  PeriodeJadwal "1" -- "0..*" JadwalSesi : memiliki
  JadwalSesi "1" -- "1..*" JadwalDosen
  PeriodeJadwal "1" -- "0..*" Notifikasi
  PeriodeJadwal "1" -- "0..*" KonflikLog : mencatat konflik

  AiSolverService ..> ConstraintSoft : use
  AiSolverService ..> ConstraintHard : use
  AiSolverService ..> KonflikLog : log
  NotifikasiService ..> Notifikasi : persist
```

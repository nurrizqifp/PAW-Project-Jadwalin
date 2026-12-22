# Evaluasi Integrasi AI Generatif — Week 13

## Identitas

- **Nama:** [isi nama]
- **NIM:** [isi NIM]
- **Repository:** https://github.com/nurrizqifp/PAW-Project-Jadwalin
- **Tanggal pengujian:** 15 Desember 2026
- **Provider yang dievaluasi:** Google Gemini API
- **Status provider nyata:** Belum diuji dengan API key/provider nyata. Pengujian UI memakai solver lokal karena `GEMINI_API_KEY` kosong; skenario 429 dan output di luar konteks memakai respons Gemini yang di-mock.

## Alur dan Data Uji

Halaman **AI Generator Solver** memanggil `POST /api/generate` tanpa payload khusus. Untuk data awal yang sudah memiliki sesi, solver membangun ulang input dari daftar sesi saat ini; jika belum ada sesi, solver mengambil mata kuliah master. Slot yang dipakai adalah slot default solver. UI menampilkan sumber engine dan alasan fallback.

Pengujian memakai data awal aplikasi di proses lokal terisolasi: **104 sesi**, **27 kode mata kuliah unik**, **21 dosen**, **12 ruangan**, dan **24 slot default**. Pemeriksaan payload menemukan **18 dari 21 dosen** tidak memiliki `hariOff` maupun `preferensiWaktu`. Baseline penjadwalan memiliki 104 sesi; validasi lokal mencatat 58 konflik/pelanggaran: 19 HC-01, 29 HC-03, dan 10 HC-LAB.

> **Batasan interpretasi:** payload yang dibangun dari sesi lama tidak menyertakan hari, jam, atau ruangan sesi tersebut. Karena itu, hasil UI membuktikan solver menyusun ulang sesi dari data mata kuliah/dosen, tetapi tidak membuktikan Gemini menerima lalu memperbaiki setiap penempatan awal yang bentrok.

## Pengujian Input Terstruktur dan Relevansi

| Jenis | Data/kondisi dan langkah | Hasil yang diamati | Skor |
|---|---|---|---:|
| Normal | Jadwal awal berisi sesi bertanda konflik. Buka **Preview & Publikasi**, lalu jalankan **AI Generator Solver → Mulai Generate Jadwal** pada proses lokal dengan key kosong. Bandingkan sesi awal dan hasil. | Sumber hasil `local-fallback`. Hasil berisi 104 sesi dan 27 kode mata kuliah; multiset kunci mata kuliah/kelas/dosen sama dengan input (tidak ada sesi hilang atau tambahan). Konflik hasil 0; 10/10 sesi praktikum berada di lab (100%). Screenshot baseline konflik dan log hasil tersedia di bawah. | **4 — hasil solver lokal** |
| Ambigu | Gunakan payload default yang memiliki banyak slot layak dan dosen tanpa preferensi. Jalankan Generate melalui UI dan periksa sumber serta hasil. | Hasil fallback valid dengan 104 sesi, 0 konflik, dan lab matching 100%. Preferensi kosong tidak menghalangi penjadwalan. Karena hasil berasal dari fallback, ini **bukan** bukti bahwa Gemini menangani ambiguitas dengan cara yang sama. | **4 — hasil solver lokal** |
| Di luar konteks | UI tidak menerima prompt atau payload bebas. Pada pengujian integrasi terisolasi, mock respons Gemini berisi `XX999`, dosen `ZZ`, ruang `UNKNOWN-ROOM`, dan waktu `18:00–20:00` yang tidak ada di slot input. | `POST /api/generate` mengembalikan HTTP 200, `source: gemini-api`, `success: true`, 0 konflik, dan 1 sesi. Referensi mata kuliah/dosen/ruang serta slot asing **lolos tanpa ditolak atau ditandai**. Pengujian ini memeriksa validasi output, bukan perilaku Gemini nyata. | **0** |

Skor 4 pada dua baris pertama hanya menilai relevansi dan validitas **hasil solver lokal**, bukan kualitas respons Gemini. Skor 0 pada skenario di luar konteks diberikan karena output dengan referensi asing diterima sebagai hasil sukses.

### Bukti UI

Jadwal awal yang ditampilkan UI memiliki sesi bertanda konflik:

![Sesi awal bertanda konflik di Preview Jadwal](./week13-normal-input-conflict.png)

Hasil Generate ketika `GEMINI_API_KEY` kosong menunjukkan sumber lokal, jumlah sesi, konflik, dan lab matching:

![Hasil Generate dengan API key kosong](./week13-key-empty-ui.png)

## Error Handling

| Skenario | Metode | Hasil aktual | Bukti |
|---|---|---|---|
| `GEMINI_API_KEY` kosong | Generate melalui UI pada proses lokal terisolasi. | Request tidak crash dan beralih ke `local-fallback`. UI menampilkan alasan key belum dikonfigurasi, 104 sesi, 0 konflik, dan 100% lab matching. Tidak ada key yang ditampilkan. UI tetap menampilkan penyelesaian Generate, bukan error toast; sumber fallback terlihat pada log. | [Screenshot fallback key kosong](./week13-key-empty-ui.png) |
| Gemini mengembalikan 429 | UI dijalankan pada proses lokal dengan fetch Gemini di-mock mengembalikan HTTP 429 dan pesan kuota uji. Bukan kuota provider nyata. | Endpoint Generate mengembalikan HTTP 200 dengan hasil `local-fallback`; log menampilkan alasan `Gemini API HTTP 429` dan hasil lokal tetap memuat 104 sesi, 0 konflik, serta 100% lab matching. Tidak ada crash. UI tidak menampilkan error toast karena fallback dianggap berhasil. | [Screenshot fallback 429 mock](./week13-429-ui.png) |

## Evaluasi Performa

Lima pemanggilan Generate dengan data dan pengaturan sama diukur menggunakan Resource Timing browser untuk request `POST /api/generate`.

| Pemanggilan | Latency request (ms) | Sumber | Sesi | Konflik | Lab |
|---:|---:|---|---:|---:|---:|
| 1 | 114,3 | local-fallback | 104 | 0 | 10/10 |
| 2 | 69,0 | local-fallback | 104 | 0 | 10/10 |
| 3 | 69,7 | local-fallback | 104 | 0 | 10/10 |
| 4 | 63,5 | local-fallback | 104 | 0 | 10/10 |
| 5 | 79,5 | local-fallback | 104 | 0 | 10/10 |

Urutan latency setelah diurutkan: 63,5; 69,0; **69,7**; 79,5; 114,3 ms. **Median: 69,7 ms.** Angka ini mengukur request lokal dengan solver fallback, bukan latency Gemini, sehingga tidak boleh dipakai untuk menyimpulkan performa provider nyata.

### Konsistensi

Tiga output tambahan dengan input dan pengaturan yang sama masing-masing berisi 104 sesi dan 27 kode mata kuliah; ketiganya memiliki signature yang sama untuk kode mata kuliah, kelas, dosen, dan jenis sesi. Semua mencatat 0 konflik dan 100% lab matching. Perbandingan ini menguji fallback lokal; perbedaan hari/ruangan tidak dijadikan syarat.

### Penggunaan Token

Metadata token tidak tersedia pada UI maupun respons aplikasi yang diamati. Jalur service hanya membaca teks kandidat Gemini dan tidak meneruskan `usageMetadata`; seluruh pengukuran UI di atas juga menggunakan fallback/mock, bukan pemanggilan provider nyata. Token input/output/total: **tidak tersedia**.

## Analisis Kualitas dan Usulan Perbaikan

- Alur UI menampilkan sumber solver dan alasan fallback, sehingga pengguna dapat membedakan hasil lokal dari Gemini. Namun, kasus key kosong dan 429 tetap berakhir sebagai tampilan sukses; pertimbangkan penanda yang lebih tegas bahwa provider gagal dan hasil berasal dari fallback.
- Validasi output yang diuji memeriksa beberapa hard constraint, tetapi tidak memeriksa bahwa mata kuliah, dosen, ruangan, dan slot berasal dari payload. Uji integrasi membuktikan satu respons dengan referensi asing dapat lolos sebagai sukses.
- Uji ini belum memverifikasi kelengkapan ketika output provider menghilangkan sesi; jumlah sesi diperiksa manual pada hasil UI normal.
- UI tidak menyediakan payload/slot uji khusus. Selain itu, waktu/ruang jadwal awal tidak ikut masuk ke payload solver. Untuk evaluasi Gemini yang sesungguhnya, jalankan ulang dengan key pada lingkungan lokal terisolasi dan simpan payload serta respons provider tanpa membocorkan kredensial.
- Provider nyata, token nyata, dan latency Gemini belum diukur karena key tidak tersedia pada lingkungan pengujian.

## Validasi Otomatis

`npm test` berhasil: **9 test files, 46 test cases passed**. Pengujian tambahan untuk referensi asing, key kosong, dan 429 dijalankan secara terisolasi; mock tidak melakukan panggilan ke Gemini nyata.

## Kesimpulan

Pada data awal aplikasi, solver lokal menghasilkan 104 sesi tanpa konflik dan menempatkan seluruh 10 sesi praktikum pada lab. UI juga menunjukkan sumber fallback dan alasan key kosong/429. Namun, hasil ini belum mengevaluasi kualitas Gemini nyata. Simulasi integrasi menemukan bahwa referensi master dan slot asing dapat lolos sebagai sukses, sehingga validasi output belum cukup untuk menjamin jadwal tetap berada dalam konteks data uji.

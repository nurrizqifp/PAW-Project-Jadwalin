const sampleDosen = [
  { id: 1, inisial: 'AS', nama: 'Ir. Asroni, S.T., M.Eng.', hariOff: null, preferensiWaktu: 'Pagi' },
  { id: 2, inisial: 'DP', nama: 'Dr. Ir. Dwijoko Purbohadi', hariOff: 'Kamis', preferensiWaktu: 'Siang' },
  { id: 3, inisial: 'QA', nama: 'Qory Aina, M.Kom.', hariOff: null, preferensiWaktu: 'Pagi' },
  { id: 4, inisial: 'HQ', nama: 'Muhammad Abdul Haq, M.Kom.', hariOff: 'Jumat', preferensiWaktu: 'Pagi' },
];

const sampleRuangan = [
  { id: 1, kode: 'F6.001', nama: 'Ruang Kuliah Besar F6.001', tipe: 'RKB', kapasitas: 100 },
  { id: 2, kode: 'F6.003', nama: 'Ruang Teori F6.003', tipe: 'Teori', kapasitas: 45 },
  { id: 3, kode: 'LAB-MM', nama: 'Lab Multimedia', tipe: 'Laboratorium', kapasitas: 40 },
  { id: 4, kode: 'LAB-BD', nama: 'Lab Basis Data', tipe: 'Laboratorium', kapasitas: 40 },
];

const sampleMatkul = [
  { id: 1, kode: 'TI501', nama: 'Pengembangan Aplikasi Web', sks: 3, kelas: 'A', jenis: 'Teori', dosenInisial: 'AS', semester: 5 },
  { id: 2, kode: 'TI502', nama: 'Praktikum Pengembangan Aplikasi Web', sks: 1, kelas: 'A', jenis: 'Praktikum', dosenInisial: 'DP;QA', semester: 5 },
  { id: 3, kode: 'TI503', nama: 'Rekayasa Perangkat Lunak', sks: 3, kelas: 'B', jenis: 'Teori', dosenInisial: 'HQ', semester: 5 },
];

const validJadwalSample = [
  {
    id: 1,
    kodeMatkul: 'TI501',
    mataKuliah: 'Pengembangan Aplikasi Web',
    sks: 3,
    kelas: 'A',
    dosenInisial: 'AS',
    ruang: 'F6.003',
    hari: 'Senin',
    jamMulai: '08:50',
    jamSelesai: '11:30',
    jenis: 'Teori',
  },
  {
    id: 2,
    kodeMatkul: 'TI502',
    mataKuliah: 'Praktikum Pengembangan Aplikasi Web',
    sks: 1,
    kelas: 'A',
    dosenInisial: 'DP;QA',
    ruang: 'LAB-MM',
    hari: 'Selasa',
    jamMulai: '12:10',
    jamSelesai: '14:50',
    jenis: 'Praktikum',
  },
];

module.exports = {
  sampleDosen,
  sampleRuangan,
  sampleMatkul,
  validJadwalSample,
};

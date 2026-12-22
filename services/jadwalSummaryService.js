const { getBaseData } = require('../controllers/baseDataHelper');

async function getSystemSummary() {
  const data = await getBaseData();

  return {
    dataSource: data.dataSource,
    periode: data.activePeriode || {
      nama: 'Semester Gasal 2026/2027',
      tahunAkademik: '2026/2027',
      semesterTipe: 'Ganjil',
      status: 'Terpublikasi',
    },
    statusJadwal: data.jadwalStatus.status,
    totalSesi: data.jadwalStatus.totalSesi,
    totalKonflik: data.jadwalStatus.totalKonflik,
    zeroClash: Boolean(data.jadwalStatus.zeroClashConfirmed),
    daftarKonflik: data.jadwalStatus.daftarKonflik || [],
    prakrsAccess: data.prakrsAccess,
    master: {
      totalDosen: data.masterSummary?.totalDosen ?? data.dosenList.length,
      totalMatkul:
        data.masterSummary?.totalMatkul ??
        data.kurikulumList.length + data.peminatanList.length,
      totalRuangan: data.masterSummary?.totalRuangan ?? data.ruanganList.length,
      totalMahasiswa: data.mahasiswaList.length,
    },
    softConstraints: data.constraints?.softConstraints || [],
  };
}

async function getPreferensiDosenList() {
  const summary = await getSystemSummary();
  return summary.softConstraints;
}

async function getKonflikSummary() {
  const summary = await getSystemSummary();
  return {
    periodeNama: summary.periode.nama,
    statusJadwal: summary.statusJadwal,
    totalSesi: summary.totalSesi,
    totalKonflik: summary.totalKonflik,
    zeroClash: summary.zeroClash,
    daftarKonflik: summary.daftarKonflik,
    dataSource: summary.dataSource,
  };
}

function formatStatusText(summary) {
  const konflikLabel =
    summary.totalKonflik === 0
      ? '0 Bentrok ✅'
      : `${summary.totalKonflik} Konflik ⚠️`;

  const prakrsLabel = summary.prakrsAccess?.isOpen
    ? `Dibuka s/d ${summary.prakrsAccess.deadline}`
    : 'Ditutup';

  const sumberLabel =
    summary.dataSource === 'postgresql' ? 'PostgreSQL' : 'Memory Fallback';

  return [
    '📊 STATUS SISTEM JADWALIN',
    '',
    `Periode Aktif: ${summary.periode?.nama || '-'}`,
    `Status Jadwal: ${summary.statusJadwal || '-'}`,
    `Total Sesi: ${summary.totalSesi ?? 0} sesi`,
    `Konflik Hard Constraint: ${konflikLabel}`,
    `Pra-KRS: ${prakrsLabel}`,
    '',
    'Ringkasan Data Master:',
    `- Dosen: ${summary.master?.totalDosen ?? 0}`,
    `- Mata Kuliah: ${summary.master?.totalMatkul ?? 0}`,
    `- Ruangan: ${summary.master?.totalRuangan ?? 0}`,
    `- Mahasiswa: ${summary.master?.totalMahasiswa ?? 0}`,
    '',
    `Sumber Data: ${sumberLabel}`,
  ].join('\n');
}

function formatPreferensiText(preferensiList) {
  if (!Array.isArray(preferensiList) || preferensiList.length === 0) {
    return '📋 PREFERENSI DOSEN\n\nBelum ada data preferensi hari bebas mengajar yang tercatat.';
  }

  const maxItems = 15;
  const shown = preferensiList.slice(0, maxItems);
  const lines = [`📋 PREFERENSI DOSEN (${preferensiList.length} data)`, ''];

  shown.forEach((item, index) => {
    const nama = item.dosenNama || '-';
    const hariOff = item.hariOff || '-';
    const waktu = item.preferensiWaktu ? ` | Waktu: ${item.preferensiWaktu}` : '';
    const alasan = item.alasan || '-';
    const status = item.status || (item.isAccommodated ? 'Terakomodir' : 'Menunggu');

    lines.push(`${index + 1}. ${nama}`);
    lines.push(`   Hari Off: ${hariOff}${waktu}`);
    lines.push(`   Alasan: ${alasan}`);
    lines.push(`   Status: ${status}`);
  });

  if (preferensiList.length > maxItems) {
    lines.push('');
    lines.push(`...dan ${preferensiList.length - maxItems} preferensi lainnya.`);
  }

  return lines.join('\n');
}

function formatKonflikText(konflikSummary) {
  if (konflikSummary.totalKonflik === 0) {
    return (
      '✅ LAPORAN KONFLIK JADWAL\n\n' +
      'Periode: ' + konflikSummary.periodeNama +
      '\nTotal Sesi: ' + konflikSummary.totalSesi + ' sesi' +
      '\nTotal Konflik: 0 (Bebas Bentrok)' +
      '\n\nSeluruh aturan hard constraint terpenuhi dan jadwal aman dipublikasikan.'
    );
  }

  const daftar = Array.isArray(konflikSummary.daftarKonflik)
    ? konflikSummary.daftarKonflik
    : [];

  const countsByCode = {};
  daftar.forEach((k) => {
    const kode = k.kode || 'LAINNYA';
    countsByCode[kode] = (countsByCode[kode] || 0) + 1;
  });

  const breakdownLines = Object.entries(countsByCode).map(
    ([kode, jumlah]) => `- ${kode}: ${jumlah}`
  );

  const maxItems = 10;
  const shown = daftar.slice(0, maxItems);
  const detailLines = shown.map(
    (k, index) => `${index + 1}. [${k.kode || 'HC'}] ${k.jenis || 'Konflik'}\n   ${k.deskripsi || '-'}`
  );

  const lines = [
    '⚠️ LAPORAN KONFLIK JADWAL',
    '',
    `Periode: ${konflikSummary.periodeNama || '-'}`,
    `Total Sesi: ${konflikSummary.totalSesi ?? 0} sesi`,
    `Total Konflik: ${konflikSummary.totalKonflik} konflik`,
    '',
    'Ringkasan per Kode:',
    ...breakdownLines,
    '',
    'Detail Konflik:',
    ...detailLines,
  ];

  if (daftar.length > maxItems) {
    lines.push('');
    lines.push(`...dan ${daftar.length - maxItems} konflik lainnya.`);
  }

  return lines.join('\n');
}

module.exports = {
  getSystemSummary,
  getPreferensiDosenList,
  getKonflikSummary,
  formatStatusText,
  formatPreferensiText,
  formatKonflikText,
};

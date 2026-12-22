const config = require('../config');
const telegramConfig = require('../config/telegram');

function getAdminChatId() {
  return telegramConfig.isPlaceholder(config.telegramChatId) ? '' : config.telegramChatId;
}

function isAdminChat(chatId) {
  const adminChatId = getAdminChatId();
  return Boolean(adminChatId) && String(chatId) === String(adminChatId);
}

function isTelegramConfigured() {
  return telegramConfig.isTokenConfigured() && Boolean(getAdminChatId());
}

/**
 * Mengirim pesan notifikasi ke Telegram admin secara fail-safe.
 * Kegagalan pengiriman tidak akan melempar error agar proses bisnis web tetap berjalan.
 */
async function sendAdminMessage(text, options = {}) {
  const adminChatId = getAdminChatId();
  const bot = telegramConfig.getBot();

  if (!bot || !adminChatId) {
    console.log('[Telegram] Notifikasi dilewati (TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum dikonfigurasi).');
    return { sent: false, skipped: true, reason: 'not_configured' };
  }

  try {
    if (bot.api && typeof bot.api.sendMessage === 'function') {
      await bot.api.sendMessage({ chat_id: adminChatId, text, ...options });
    } else if (typeof bot.sendMessage === 'function') {
      await bot.sendMessage(adminChatId, text, options);
    } else {
      throw new Error('Instance Telegram bot tidak mendukung sendMessage');
    }
    return { sent: true };
  } catch (err) {
    console.error('[Telegram] Gagal mengirim notifikasi ke admin:', err.message);
    return { sent: false, error: err.message };
  }
}

function formatWaktuWIB(date = new Date()) {
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `${formatted} WIB`;
}

async function notifyPreferensiDosen({
  dosenNama,
  dosenInisial,
  hariOff,
  preferensiWaktu,
  alasan,
  status,
}) {
  const labelDosen = dosenInisial ? `${dosenNama} (${dosenInisial})` : dosenNama;
  const text = [
    '🔔 PREFERENSI DOSEN BARU',
    '',
    `Dosen: ${labelDosen || '-'}`,
    `Hari Bebas Mengajar: ${hariOff || '-'}`,
    `Preferensi Waktu: ${preferensiWaktu || '-'}`,
    `Alasan: ${alasan || '-'}`,
    `Status: ${status || 'Tercatat'}`,
    `Waktu: ${formatWaktuWIB()}`,
  ].join('\n');

  return sendAdminMessage(text);
}

async function notifyPrakrsSaved({
  nama,
  nim,
  semester,
  kodePeminatan,
  jumlahMatkul,
  totalSks,
  zeroClash,
}) {
  const statusBentrok = zeroClash ? 'Bebas Bentrok (0 Konflik)' : 'Perlu Cek Konflik';
  const text = [
    '📚 RENCANA PRA-KRS DISIMPAN',
    '',
    `Mahasiswa: ${nama || '-'}`,
    `NIM: ${nim || '-'}`,
    `Semester: ${semester ?? '-'} | Peminatan: ${kodePeminatan || '-'}`,
    `Jumlah Mata Kuliah: ${jumlahMatkul ?? 0}`,
    `Total SKS: ${totalSks ?? 0} SKS`,
    `Status: ${statusBentrok}`,
    `Waktu: ${formatWaktuWIB()}`,
  ].join('\n');

  return sendAdminMessage(text);
}

async function notifyRevisiJadwal({
  kodeMatkul,
  mataKuliah,
  kelas,
  lama,
  baru,
  aktor,
  totalKonflik = 0,
}) {
  const statusKonflik = totalKonflik > 0 ? `${totalKonflik} konflik terdeteksi` : '0 konflik (aman)';
  const text = [
    '✏️ REVISI SLOT JADWAL',
    '',
    `Mata Kuliah: ${kodeMatkul || '-'} - ${mataKuliah || '-'} (Kelas ${kelas || '-'})`,
    `Jadwal Lama: ${lama || '-'}`,
    `Jadwal Baru: ${baru || '-'}`,
    `Diubah Oleh: ${aktor || 'Admin Akademik'}`,
    `Status Konflik: ${statusKonflik}`,
    `Waktu: ${formatWaktuWIB()}`,
  ].join('\n');

  return sendAdminMessage(text);
}

async function notifyPublikasiJadwal({
  periodeNama,
  versi,
  jumlahSesi,
  totalKonflik = 0,
}) {
  const text = [
    '📢 JADWAL KULIAH TERPUBLIKASI',
    '',
    `Periode: ${periodeNama || '-'}`,
    `Versi Publikasi: ${versi || 'v1.0'}`,
    `Total Sesi: ${jumlahSesi ?? 0} sesi`,
    `Status: Terpublikasi (${totalKonflik} Bentrok)`,
    `Waktu: ${formatWaktuWIB()}`,
  ].join('\n');

  return sendAdminMessage(text);
}

module.exports = {
  getAdminChatId,
  isAdminChat,
  isTelegramConfigured,
  sendAdminMessage,
  formatWaktuWIB,
  notifyPreferensiDosen,
  notifyPrakrsSaved,
  notifyRevisiJadwal,
  notifyPublikasiJadwal,
};

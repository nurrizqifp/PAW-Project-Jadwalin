const config = require('../../config');
const telegramService = require('../../services/telegramService');

async function handleStart(ctx) {
  const chatId = ctx.chatId ?? ctx.chat?.id;

  if (!telegramService.isAdminChat(chatId)) {
    await ctx.reply(
      `Halo! Bot ini khusus untuk Admin Akademik ${config.appName}. Silakan gunakan portal web Jadwalin untuk melihat jadwal perkuliahan.`
    );
    return;
  }

  const text = [
    `👋 Halo Admin! Bot ${config.appName} siap digunakan.`,
    '',
    'Perintah yang tersedia:',
    '/start - Menampilkan panduan penggunaan bot',
    '/status - Ringkasan periode aktif, sesi jadwal, konflik, dan data master',
    '/preferensi - Daftar preferensi hari bebas mengajar dosen',
    '/konflik - Laporan pelanggaran hard constraint jadwal saat ini',
    '',
    'Anda juga akan otomatis menerima notifikasi di sini setiap ada pembaruan preferensi dosen, simpan Pra-KRS, revisi slot, atau publikasi jadwal dari aplikasi web.',
  ].join('\n');

  await ctx.reply(text);
}

function registerStartHandler(bot) {
  bot.command('start', handleStart);
}

module.exports = {
  registerStartHandler,
  handleStart,
};

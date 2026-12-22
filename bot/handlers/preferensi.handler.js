const telegramService = require('../../services/telegramService');
const jadwalSummaryService = require('../../services/jadwalSummaryService');

async function handlePreferensi(ctx) {
  const chatId = ctx.chatId ?? ctx.chat?.id;

  if (!telegramService.isAdminChat(chatId)) {
    await ctx.reply('⛔ Akses ditolak. Perintah /preferensi hanya tersedia untuk Admin Akademik.');
    return;
  }

  try {
    const list = await jadwalSummaryService.getPreferensiDosenList();
    await ctx.reply(jadwalSummaryService.formatPreferensiText(list));
  } catch (err) {
    console.error('[Telegram Bot] Error /preferensi:', err.message);
    await ctx.reply('Gagal mengambil daftar preferensi dosen. Silakan coba lagi.');
  }
}

function registerPreferensiHandler(bot) {
  bot.command('preferensi', handlePreferensi);
}

module.exports = {
  registerPreferensiHandler,
  handlePreferensi,
};

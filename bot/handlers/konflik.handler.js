const telegramService = require('../../services/telegramService');
const jadwalSummaryService = require('../../services/jadwalSummaryService');

async function handleKonflik(ctx) {
  const chatId = ctx.chatId ?? ctx.chat?.id;

  if (!telegramService.isAdminChat(chatId)) {
    await ctx.reply('⛔ Akses ditolak. Perintah /konflik hanya tersedia untuk Admin Akademik.');
    return;
  }

  try {
    const konflik = await jadwalSummaryService.getKonflikSummary();
    await ctx.reply(jadwalSummaryService.formatKonflikText(konflik));
  } catch (err) {
    console.error('[Telegram Bot] Error /konflik:', err.message);
    await ctx.reply('Gagal mengambil laporan konflik jadwal. Silakan coba lagi.');
  }
}

function registerKonflikHandler(bot) {
  bot.command('konflik', handleKonflik);
}

module.exports = {
  registerKonflikHandler,
  handleKonflik,
};

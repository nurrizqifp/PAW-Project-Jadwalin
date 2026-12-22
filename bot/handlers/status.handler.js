const telegramService = require('../../services/telegramService');
const jadwalSummaryService = require('../../services/jadwalSummaryService');

async function handleStatus(ctx) {
  const chatId = ctx.chatId ?? ctx.chat?.id;

  if (!telegramService.isAdminChat(chatId)) {
    await ctx.reply('⛔ Akses ditolak. Perintah /status hanya tersedia untuk Admin Akademik.');
    return;
  }

  try {
    const summary = await jadwalSummaryService.getSystemSummary();
    await ctx.reply(jadwalSummaryService.formatStatusText(summary));
  } catch (err) {
    console.error('[Telegram Bot] Error /status:', err.message);
    await ctx.reply('Gagal mengambil status sistem. Silakan coba lagi.');
  }
}

function registerStatusHandler(bot) {
  bot.command('status', handleStatus);
}

module.exports = {
  registerStatusHandler,
  handleStatus,
};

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

module.exports = {
  getAdminChatId,
  isAdminChat,
  isTelegramConfigured,
  sendAdminMessage,
};

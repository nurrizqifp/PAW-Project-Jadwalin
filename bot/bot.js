const { getBot, startPollingBot, stopPollingBot } = require('../config/telegram');

let initialized = false;

function startBot() {
  const bot = getBot();
  if (!bot) {
    console.warn('[Telegram Bot] TELEGRAM_BOT_TOKEN belum dikonfigurasi di .env — bot tidak dijalankan.');
    return null;
  }

  if (!initialized) {
    if (typeof bot.catch === 'function') {
      bot.catch((err) => {
        console.error('[Telegram Bot] Handler error:', err?.message || err);
      });
    }
    initialized = true;
  }

  startPollingBot();
  console.log('[Telegram Bot] Aktif dengan mode Long Polling.');
  return bot;
}

async function stopBot() {
  await stopPollingBot();
  initialized = false;
}

module.exports = {
  startBot,
  stopBot,
};

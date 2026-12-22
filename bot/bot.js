const { getBot, startPollingBot, stopPollingBot } = require('../config/telegram');
const { registerStartHandler } = require('./handlers/start.handler');
const { registerStatusHandler } = require('./handlers/status.handler');
const { registerPreferensiHandler } = require('./handlers/preferensi.handler');
const { registerKonflikHandler } = require('./handlers/konflik.handler');

let initialized = false;

function registerHandlers(bot) {
  registerStartHandler(bot);
  registerStatusHandler(bot);
  registerPreferensiHandler(bot);
  registerKonflikHandler(bot);

  if (typeof bot.catch === 'function') {
    bot.catch((err) => {
      console.error('[Telegram Bot] Handler error:', err?.message || err);
    });
  }
}

function startBot() {
  const bot = getBot();
  if (!bot) {
    console.warn('[Telegram Bot] TELEGRAM_BOT_TOKEN belum dikonfigurasi di .env — bot tidak dijalankan.');
    return null;
  }

  if (!initialized) {
    registerHandlers(bot);
    initialized = true;
  }

  startPollingBot();
  console.log('[Telegram Bot] Aktif dengan mode Long Polling (/start, /status, /preferensi, /konflik).');
  return bot;
}

async function stopBot() {
  await stopPollingBot();
  initialized = false;
}

module.exports = {
  startBot,
  stopBot,
  registerHandlers,
};

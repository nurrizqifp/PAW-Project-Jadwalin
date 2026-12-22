const { Bot } = require('node-telegram-bot-api');
const config = require('./index');

const PLACEHOLDER_RE = /^(your_|isi[-_]|example|placeholder|xxx)/i;

let botInstance = null;
let pollingPromise = null;

function isPlaceholder(value) {
  return !value || PLACEHOLDER_RE.test(String(value).trim());
}

function isTokenConfigured() {
  return !isPlaceholder(config.telegramBotToken);
}

/**
 * Mengembalikan instance bot lazy tanpa mengaktifkan polling.
 * Aman dipakai saat unit test atau untuk pengiriman notifikasi keluar.
 */
function getBot() {
  if (botInstance) {
    return botInstance;
  }

  if (!isTokenConfigured()) {
    return null;
  }

  botInstance = new Bot(config.telegramBotToken);
  return botInstance;
}

/**
 * Menginisialisasi dan mengaktifkan Long Polling (maksimal 1 proses polling per token).
 */
function startPollingBot(options = {}) {
  const bot = getBot();
  if (!bot) {
    console.warn('[Telegram Bot] TELEGRAM_BOT_TOKEN belum dikonfigurasi di .env — bot tidak dijalankan.');
    return null;
  }

  if (typeof bot.isRunning === 'function' && bot.isRunning()) {
    return bot;
  }

  pollingPromise = bot
    .startPolling(undefined, {
      onError: (err) => {
        console.error('[Telegram Bot] Polling error:', err?.message || err);
      },
      ...options,
    })
    .catch((err) => {
      console.error('[Telegram Bot] Long Polling berhenti karena error:', err?.message || err);
    })
    .finally(() => {
      pollingPromise = null;
    });

  return bot;
}

async function stopPollingBot() {
  if (botInstance && typeof botInstance.isRunning === 'function' && botInstance.isRunning()) {
    botInstance.stop();
  }
  if (pollingPromise) {
    await pollingPromise.catch(() => {});
  }
  if (botInstance && typeof botInstance.close === 'function') {
    await botInstance.close().catch(() => {});
  }
  botInstance = null;
  pollingPromise = null;
}

function setBotInstance(instance) {
  botInstance = instance;
}

function resetBotInstance() {
  botInstance = null;
  pollingPromise = null;
}

module.exports = {
  getBot,
  startPollingBot,
  stopPollingBot,
  isTokenConfigured,
  isPlaceholder,
  setBotInstance,
  resetBotInstance,
};

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'jadwalin_test_secret_key_2026';
process.env.TELEGRAM_BOT_TOKEN = 'your_test_telegram_token';
process.env.TELEGRAM_CHAT_ID = 'your_test_telegram_chat_id';

const fs = require('fs');

// Cegah middleware logger menulis ke logs/logger.md selama pengujian berjalan
vi.spyOn(fs, 'appendFile').mockImplementation((...args) => {
  const cb = args[args.length - 1];
  if (typeof cb === 'function') cb(null);
});

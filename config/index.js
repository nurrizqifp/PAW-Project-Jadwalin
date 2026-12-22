const path = require('path');
<<<<<<< HEAD
require('dotenv').config();

module.exports = {
  appName: process.env.APP_NAME || 'Jadwalin',
=======
const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  appName: process.env.APP_NAME || 'Jadwalin',
  appVersion: process.env.APP_VERSION || 'v1.0.0',
>>>>>>> 89dc37429631f3a9cf1fed3d7212f4032226f7b8
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`,
  logDir: path.join(__dirname, '..', process.env.LOG_DIR || 'logs'),
  logFile: process.env.LOG_FILE || 'logger.md',
<<<<<<< HEAD
=======
  get geminiApiKey() {
    if (process.env.NODE_ENV !== 'test') {
      dotenv.config({ override: true });
    }
    return process.env.GEMINI_API_KEY || '';
  },
  get geminiModel() {
    if (process.env.NODE_ENV !== 'test') {
      dotenv.config({ override: true });
    }
    return process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
  },
  jwtSecret: process.env.JWT_SECRET || '',
<<<<<<< HEAD
  get telegramBotToken() {
    return (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  },
  get telegramChatId() {
    return (process.env.TELEGRAM_CHAT_ID || '').trim();
  },
=======
>>>>>>> 89dc37429631f3a9cf1fed3d7212f4032226f7b8
>>>>>>> f1631f1ededfefaf1839b77817e2ef4891e3a201
};


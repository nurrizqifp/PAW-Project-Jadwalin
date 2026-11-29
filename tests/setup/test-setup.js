process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'jadwalin_test_secret_key_2026';

const fs = require('fs');

// Cegah middleware logger menulis ke logs/logger.md selama pengujian berjalan
vi.spyOn(fs, 'appendFile').mockImplementation((...args) => {
  const cb = args[args.length - 1];
  if (typeof cb === 'function') cb(null);
});

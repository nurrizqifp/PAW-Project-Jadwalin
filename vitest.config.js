const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/setup/test-setup.js'],
    include: ['tests/**/*.test.js'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: './coverage',
      include: [
        'services/**/*.js',
        'middlewares/**/*.js',
        'controllers/authController.js',
        'routes/api/**/*.js',
      ],
      exclude: [
        'node_modules/**',
        'tests/**',
        'coverage/**',
      ],
    },
  },
});

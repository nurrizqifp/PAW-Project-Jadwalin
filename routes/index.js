const express = require('express');
const webRoutes = require('./web');
const apiRoutes = require('./api');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'jadwalin',
    timestamp: new Date().toISOString(),
    uptimeDetik: Math.round(process.uptime()),
  });
});

router.get('/ready', async (req, res) => {
  try {
    const { sequelize } = require('../config/database');
    await sequelize.authenticate();
    return res.status(200).json({ status: 'ready', database: 'ready' });
  } catch (error) {
    console.warn('[Readiness] Database unavailable:', error.message);
    return res.status(503).json({ status: 'not_ready', database: 'unavailable' });
  }
});

router.use('/api', apiRoutes);
router.use('/', webRoutes);

module.exports = router;


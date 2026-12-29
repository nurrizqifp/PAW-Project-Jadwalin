const {
  parseArgs,
  parseLogLine,
  analyzeLogContent,
} = require('../../../scripts/analyze-logs');

describe('scripts/analyze-logs.js', () => {
  it('mem-parsing baris 6 kolom (legacy) dan 7 kolom (Week 15)', () => {
    const legacy = parseLogLine('| 22/12/2026, 12.17.37 | GET | /api/status | 200 | 12.6 ms | 127.0.0.1 |');
    expect(legacy).toEqual({
      columnCount: 6,
      waktu: '22/12/2026, 12.17.37',
      requestId: null,
      method: 'GET',
      url: '/api/status',
      statusCode: 200,
      durationMs: 12.6,
      ip: '127.0.0.1',
    });

    const week15 = parseLogLine('| 29/12/2026, 20.42.11 | w15main-health-1 | GET | /health | 200 | 1.4 ms | ::ffff:127.0.0.1 |');
    expect(week15).toEqual({
      columnCount: 7,
      waktu: '29/12/2026, 20.42.11',
      requestId: 'w15main-health-1',
      method: 'GET',
      url: '/health',
      statusCode: 200,
      durationMs: 1.4,
      ip: '::ffff:127.0.0.1',
    });
  });

  it('mendeteksi header/row mismatch, mengelompokkan status 2xx/4xx/5xx, dan menghitung persentil', () => {
    const sample = [
      '# Log Request HTTP - Jadwalin',
      '',
      '| Waktu (WIB) | Method | URL | Status | Durasi | IP |',
      '|---|---|---|---|---|---|',
      '| 22/12/2026, 12.17.37 | GET | /api/constraints | 401 | 7.7 ms | 127.0.0.1 |',
      '| 29/12/2026, 20.42.11 | w15main-health-1 | GET | /health | 200 | 1.0 ms | 127.0.0.1 |',
      '| 29/12/2026, 20.42.11 | w15main-health-2 | GET | /health | 200 | 3.0 ms | 127.0.0.1 |',
      '| 29/12/2026, 20.42.11 | w15main-api-1 | GET | /api/x | 404 | 2.0 ms | 127.0.0.1 |',
      '| 29/12/2026, 20.42.11 | w15main-ready-1 | GET | /ready | 503 | 5.0 ms | 127.0.0.1 |',
      '| 29/12/2026, 20.42.11 | other-1 | GET | / | 200 | 10.0 ms | 127.0.0.1 |',
    ].join('\n');

    const full = analyzeLogContent(sample);
    expect(full.headerColumns).toBe(6);
    expect(full.totalRows).toBe(6);
    expect(full.legacy6ColRows).toBe(1);
    expect(full.week15SevenColRows).toBe(5);
    expect(full.formatMismatchCount).toBe(5);

    const filtered = analyzeLogContent(sample, { requestIdPrefix: 'w15main' });
    expect(filtered.matchedRows).toBe(4);
    expect(filtered.status2xx).toBe(2);
    expect(filtered.error4xx).toBe(1);
    expect(filtered.error5xx).toBe(1);
    expect(filtered.failedRows).toBe(2);
    expect(filtered.statusCounts).toEqual({ 200: 2, 404: 1, 503: 1 });

    const health = filtered.perEndpoint.find((ep) => ep.endpoint === 'GET /health');
    expect(health.minMs).toBe(1);
    expect(health.maxMs).toBe(3);
    expect(health.avgMs).toBe(2);
    expect(health.p50Ms).toBe(1);
    expect(health.p95Ms).toBe(3);
    expect(filtered.recurringErrors).toHaveLength(2);
  });

  it('mem-parsing argumen CLI dengan benar', () => {
    const cfg = parseArgs(['--file', 'logs/custom.md', '-p', 'w15main']);
    expect(cfg.filePath).toBe('logs/custom.md');
    expect(cfg.requestIdPrefix).toBe('w15main');
  });
});

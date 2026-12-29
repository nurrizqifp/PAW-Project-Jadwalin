const http = require('http');
const {
  calculatePercentile,
  parseArgs,
  runLoadTest,
  formatMarkdownTable,
} = require('../../../scripts/load-test');

describe('scripts/load-test.js', () => {
  describe('calculatePercentile', () => {
    it('mengembalikan null untuk array kosong', () => {
      expect(calculatePercentile([], 50)).toBeNull();
      expect(calculatePercentile([], 95)).toBeNull();
      expect(calculatePercentile([], 99)).toBeNull();
    });

    it('menghitung nearest-rank p50, p95, dan p99 dengan benar', () => {
      const values = Array.from({ length: 100 }, (_, i) => i + 1);
      expect(calculatePercentile(values, 50)).toBe(50);
      expect(calculatePercentile(values, 95)).toBe(95);
      expect(calculatePercentile(values, 99)).toBe(99);
    });
  });

  describe('parseArgs', () => {
    it('menggunakan nilai default sesuai contoh konfigurasi Bagian 6', () => {
      const cfg = parseArgs([], {});
      expect(cfg.baseUrl).toBe('http://localhost:3000');
      expect(cfg.requests).toBe(200);
      expect(cfg.concurrency).toBe(20);
      expect(cfg.timeoutMs).toBe(5000);
      expect(cfg.endpoints).toEqual(['/health', '/']);
      expect(cfg.keepAlive).toBe(true);
      expect(cfg.runId).toBeNull();
    });

    it('mem-parsing override CLI termasuk --run-id dengan benar', () => {
      const cfg = parseArgs(
        [
          '--url', 'http://localhost:4000',
          '-n', '50',
          '-c', '5',
          '--timeout=2000',
          '-e', '/health,/ready,/',
          '--run-id', 'w15test',
          '--no-keep-alive',
        ],
        {}
      );
      expect(cfg.baseUrl).toBe('http://localhost:4000');
      expect(cfg.requests).toBe(50);
      expect(cfg.concurrency).toBe(5);
      expect(cfg.timeoutMs).toBe(2000);
      expect(cfg.endpoints).toEqual(['/health', '/ready', '/']);
      expect(cfg.runId).toBe('w15test');
      expect(cfg.keepAlive).toBe(false);
    });

    it('menolak nilai requests/concurrency yang tidak valid', () => {
      expect(() => parseArgs(['--requests', '0'], {})).toThrow();
      expect(() => parseArgs(['--concurrency', '-2'], {})).toThrow();
    });
  });

  describe('runLoadTest (HTTP server lokal)', () => {
    let server;
    let baseUrl;
    const timers = new Set();
    const receivedRequestIds = [];

    beforeAll(async () => {
      server = http.createServer((req, res) => {
        if (req.headers['x-request-id']) {
          receivedRequestIds.push(req.headers['x-request-id']);
        }
        if (req.url === '/ok') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ status: 'ok' }));
        } else if (req.url === '/not-found') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'not found' }));
        } else if (req.url === '/server-error') {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'internal error' }));
        } else if (req.url === '/slow') {
          const t = setTimeout(() => {
            timers.delete(t);
            if (!res.destroyed) {
              res.writeHead(200, { 'Content-Type': 'text/plain' });
              res.end('late');
            }
          }, 500);
          timers.add(t);
          res.on('close', () => {
            clearTimeout(t);
            timers.delete(t);
          });
        } else {
          res.writeHead(404);
          res.end();
        }
      });

      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
    });

    afterAll(async () => {
      for (const t of timers) clearTimeout(t);
      timers.clear();
      await new Promise((resolve) => server.close(resolve));
    });

    it('mengklasifikasikan 200, 4xx, 5xx, dan timeout serta menyertakan runId pada X-Request-Id', async () => {
      const report = await runLoadTest({
        baseUrl,
        requests: 6,
        concurrency: 3,
        timeoutMs: 120,
        runId: 'utrun',
        endpoints: ['/ok', '/not-found', '/server-error', '/slow'],
      });

      expect(report.runId).toBe('utrun');
      expect(receivedRequestIds.some((id) => id.startsWith('utrun-ok-'))).toBe(true);

      const byEndpoint = Object.fromEntries(report.summaries.map((s) => [s.endpoint, s]));

      const ok = byEndpoint['/ok'];
      expect(ok.totalRequests).toBe(6);
      expect(ok.successCount).toBe(6);
      expect(ok.failedCount).toBe(0);
      expect(ok.error4xx).toBe(0);
      expect(ok.error5xx).toBe(0);
      expect(ok.timeoutCount).toBe(0);
      expect(ok.statusCounts).toEqual({ 200: 6 });
      expect(ok.rps).toBeGreaterThan(0);
      expect(ok.p50Ms).toBeLessThanOrEqual(ok.p95Ms);
      expect(ok.p95Ms).toBeLessThanOrEqual(ok.p99Ms);

      const err404 = byEndpoint['/not-found'];
      expect(err404.successCount).toBe(0);
      expect(err404.failedCount).toBe(6);
      expect(err404.error4xx).toBe(6);
      expect(err404.error5xx).toBe(0);
      expect(err404.timeoutCount).toBe(0);
      expect(err404.statusCounts).toEqual({ 404: 6 });

      const err500 = byEndpoint['/server-error'];
      expect(err500.successCount).toBe(0);
      expect(err500.failedCount).toBe(6);
      expect(err500.error4xx).toBe(0);
      expect(err500.error5xx).toBe(6);
      expect(err500.timeoutCount).toBe(0);
      expect(err500.statusCounts).toEqual({ 500: 6 });

      const slow = byEndpoint['/slow'];
      expect(slow.successCount).toBe(0);
      expect(slow.failedCount).toBe(6);
      expect(slow.timeoutCount).toBe(6);
      expect(slow.networkErrorCount).toBe(0);
      expect(slow.p50Ms).toBeNull();
      expect(slow.rps).toBeGreaterThan(0);

      const md = formatMarkdownTable(report);
      expect(md).toContain('### Tabel Hasil Load Testing');
      expect(md).toContain('### Rekapitulasi Error');
      expect(md).toContain('| 200 OK | 6 |');
      expect(md).toContain('| 4xx | 6 |');
      expect(md).toContain('| 5xx | 6 |');
      expect(md).toContain('| Timeout | 6 |');
    });
  });
});

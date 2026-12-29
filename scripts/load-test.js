'use strict';

const http = require('http');
const https = require('https');
const { URL } = require('url');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_CONFIG = {
  baseUrl: 'http://localhost:3000',
  requests: 200,
  concurrency: 20,
  timeoutMs: 5000,
  endpoints: ['/health', '/'],
  keepAlive: true,
  runId: null,
  jsonPath: null,
  help: false,
};

function parsePositiveInt(raw, fallback, name) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Nilai ${name} harus berupa bilangan bulat positif, diterima: "${raw}"`);
  }
  return num;
}

function parseEndpoints(raw, fallback) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const list = String(raw)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => (item.startsWith('/') ? item : `/${item}`));
  if (list.length === 0) {
    throw new Error('Daftar endpoint tidak boleh kosong.');
  }
  return list;
}

function sanitizeRunId(raw) {
  const cleaned = String(raw || '').trim().replace(/[^A-Za-z0-9._:-]/g, '');
  if (!cleaned) {
    throw new Error(`Nilai run-id tidak valid: "${raw}"`);
  }
  return cleaned.slice(0, 64);
}

function parseArgs(argv = [], env = process.env) {
  const config = {
    baseUrl: env.LOAD_TEST_URL || DEFAULT_CONFIG.baseUrl,
    requests: parsePositiveInt(env.LOAD_TEST_REQUESTS, DEFAULT_CONFIG.requests, 'LOAD_TEST_REQUESTS'),
    concurrency: parsePositiveInt(env.LOAD_TEST_CONCURRENCY, DEFAULT_CONFIG.concurrency, 'LOAD_TEST_CONCURRENCY'),
    timeoutMs: parsePositiveInt(env.LOAD_TEST_TIMEOUT_MS, DEFAULT_CONFIG.timeoutMs, 'LOAD_TEST_TIMEOUT_MS'),
    endpoints: parseEndpoints(env.LOAD_TEST_ENDPOINTS, [...DEFAULT_CONFIG.endpoints]),
    keepAlive: DEFAULT_CONFIG.keepAlive,
    runId: env.LOAD_TEST_RUN_ID ? sanitizeRunId(env.LOAD_TEST_RUN_ID) : null,
    jsonPath: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) {
        throw new Error(`Argumen ${arg} membutuhkan nilai.`);
      }
      i += 1;
      return argv[i];
    };

    if (arg === '--help' || arg === '-h') {
      config.help = true;
    } else if (arg === '--url') {
      config.baseUrl = next();
    } else if (arg.startsWith('--url=')) {
      config.baseUrl = arg.slice('--url='.length);
    } else if (arg === '--requests' || arg === '-n') {
      config.requests = parsePositiveInt(next(), config.requests, 'requests');
    } else if (arg.startsWith('--requests=')) {
      config.requests = parsePositiveInt(arg.slice('--requests='.length), config.requests, 'requests');
    } else if (arg === '--concurrency' || arg === '-c') {
      config.concurrency = parsePositiveInt(next(), config.concurrency, 'concurrency');
    } else if (arg.startsWith('--concurrency=')) {
      config.concurrency = parsePositiveInt(arg.slice('--concurrency='.length), config.concurrency, 'concurrency');
    } else if (arg === '--timeout' || arg === '-t') {
      config.timeoutMs = parsePositiveInt(next(), config.timeoutMs, 'timeout');
    } else if (arg.startsWith('--timeout=')) {
      config.timeoutMs = parsePositiveInt(arg.slice('--timeout='.length), config.timeoutMs, 'timeout');
    } else if (arg === '--endpoints' || arg === '-e') {
      config.endpoints = parseEndpoints(next(), config.endpoints);
    } else if (arg.startsWith('--endpoints=')) {
      config.endpoints = parseEndpoints(arg.slice('--endpoints='.length), config.endpoints);
    } else if (arg === '--run-id') {
      config.runId = sanitizeRunId(next());
    } else if (arg.startsWith('--run-id=')) {
      config.runId = sanitizeRunId(arg.slice('--run-id='.length));
    } else if (arg === '--no-keep-alive') {
      config.keepAlive = false;
    } else if (arg === '--json') {
      config.jsonPath = next();
    } else if (arg.startsWith('--json=')) {
      config.jsonPath = arg.slice('--json='.length);
    } else {
      throw new Error(`Opsi tidak dikenal: "${arg}". Gunakan --help untuk panduan.`);
    }
  }

  const parsed = new URL(config.baseUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Protokol tidak didukung: "${parsed.protocol}". Gunakan http: atau https:.`);
  }

  return config;
}

function calculatePercentile(values, percentile) {
  if (!Array.isArray(values) || values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((percentile / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function sanitizeEndpointTag(endpoint) {
  if (endpoint === '/') return 'root';
  return endpoint.replace(/^\/+/, '').replace(/[^a-zA-Z0-9]/g, '_') || 'root';
}

function sendSingleRequest(targetUrl, { timeoutMs = 5000, agent, requestId } = {}) {
  return new Promise((resolve) => {
    const parsedUrl = new URL(targetUrl);
    const client = parsedUrl.protocol === 'https:' ? https : http;
    const reqId = requestId || `w15-${crypto.randomUUID()}`;
    const startNs = process.hrtime.bigint();
    let settled = false;

    const finish = (outcome) => {
      if (settled) return;
      settled = true;
      const latencyMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      resolve({
        ...outcome,
        latencyMs: Number(latencyMs.toFixed(2)),
        requestId: reqId,
      });
    };

    const req = client.request(
      {
        protocol: parsedUrl.protocol,
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method: 'GET',
        agent,
        headers: {
          'X-Request-Id': reqId,
          'User-Agent': 'jadwalin-load-test/1.0',
        },
      },
      (res) => {
        res.on('data', () => {});
        res.on('end', () => {
          finish({
            type: 'response',
            statusCode: res.statusCode,
            responseRequestId: res.headers['x-request-id'] || null,
          });
        });
        res.on('error', (err) => {
          finish({
            type: 'network_error',
            statusCode: null,
            errorCode: err.code || 'RESPONSE_ERROR',
            errorMessage: err.message,
          });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      finish({
        type: 'timeout',
        statusCode: null,
        errorCode: 'ETIMEDOUT',
        errorMessage: `Request timeout setelah ${timeoutMs} ms`,
      });
      req.destroy();
    });

    req.on('error', (err) => {
      finish({
        type: 'network_error',
        statusCode: null,
        errorCode: err.code || 'REQUEST_ERROR',
        errorMessage: err.message,
      });
    });

    req.end();
  });
}

function summarizeEndpointResults(endpoint, results, totalDurationMs, options = {}) {
  const latencies = [];
  const statusCounts = {};
  const networkErrors = {};

  let status2xx = 0;
  let status3xx = 0;
  let error4xx = 0;
  let error5xx = 0;
  let timeoutCount = 0;
  let networkErrorCount = 0;

  for (const r of results) {
    if (r.type === 'response' && typeof r.statusCode === 'number') {
      const codeKey = String(r.statusCode);
      statusCounts[codeKey] = (statusCounts[codeKey] || 0) + 1;
      latencies.push(r.latencyMs);

      if (r.statusCode >= 200 && r.statusCode < 300) {
        status2xx += 1;
      } else if (r.statusCode >= 300 && r.statusCode < 400) {
        status3xx += 1;
      } else if (r.statusCode >= 400 && r.statusCode < 500) {
        error4xx += 1;
      } else if (r.statusCode >= 500 && r.statusCode < 600) {
        error5xx += 1;
      }
    } else if (r.type === 'timeout') {
      timeoutCount += 1;
    } else {
      networkErrorCount += 1;
      const errKey = r.errorCode || 'UNKNOWN';
      networkErrors[errKey] = (networkErrors[errKey] || 0) + 1;
    }
  }

  const totalRequests = results.length;
  const successCount = status2xx + status3xx;
  const failedCount = error4xx + error5xx + timeoutCount + networkErrorCount;
  const durationSec = totalDurationMs / 1000;
  const rps = durationSec > 0 ? Number((totalRequests / durationSec).toFixed(2)) : 0;

  const avgMs =
    latencies.length > 0
      ? Number((latencies.reduce((sum, val) => sum + val, 0) / latencies.length).toFixed(2))
      : null;
  const minMs = latencies.length > 0 ? Number(Math.min(...latencies).toFixed(2)) : null;
  const maxMs = latencies.length > 0 ? Number(Math.max(...latencies).toFixed(2)) : null;

  return {
    endpoint,
    totalRequests,
    concurrency: options.concurrency || 1,
    timeoutMs: options.timeoutMs || 5000,
    totalDurationMs: Number(totalDurationMs.toFixed(2)),
    rps,
    successCount,
    failedCount,
    status2xx,
    status3xx,
    error4xx,
    error5xx,
    timeoutCount,
    networkErrorCount,
    statusCounts,
    networkErrors,
    minMs,
    avgMs,
    p50Ms: calculatePercentile(latencies, 50),
    p95Ms: calculatePercentile(latencies, 95),
    p99Ms: calculatePercentile(latencies, 99),
    maxMs,
  };
}

async function runEndpointLoadTest(baseUrl, endpoint, options = {}) {
  const requests = options.requests || DEFAULT_CONFIG.requests;
  const concurrency = Math.min(options.concurrency || DEFAULT_CONFIG.concurrency, requests);
  const timeoutMs = options.timeoutMs || DEFAULT_CONFIG.timeoutMs;
  const keepAlive = options.keepAlive !== undefined ? options.keepAlive : DEFAULT_CONFIG.keepAlive;
  const runId = options.runId || `w15-${Date.now()}`;
  const endpointTag = sanitizeEndpointTag(endpoint);

  const targetUrl = new URL(endpoint, baseUrl).toString();
  const parsedUrl = new URL(targetUrl);
  const AgentClass = parsedUrl.protocol === 'https:' ? https.Agent : http.Agent;
  const agent = new AgentClass({
    keepAlive,
    maxSockets: concurrency,
  });

  const results = new Array(requests);
  let nextIndex = 0;
  const startNs = process.hrtime.bigint();

  const worker = async () => {
    while (true) {
      const idx = nextIndex;
      nextIndex += 1;
      if (idx >= requests) return;

      const reqId = `${runId}-${endpointTag}-${idx + 1}`;
      results[idx] = await sendSingleRequest(targetUrl, {
        timeoutMs,
        agent,
        requestId: reqId,
      });
    }
  };

  try {
    const workers = Array.from({ length: concurrency }, () => worker());
    await Promise.all(workers);
  } finally {
    agent.destroy();
  }

  const totalDurationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
  return summarizeEndpointResults(endpoint, results, totalDurationMs, {
    concurrency,
    timeoutMs,
  });
}

async function runLoadTest(config = {}) {
  const baseUrl = config.baseUrl || DEFAULT_CONFIG.baseUrl;
  const requests = config.requests || DEFAULT_CONFIG.requests;
  const concurrency = config.concurrency || DEFAULT_CONFIG.concurrency;
  const timeoutMs = config.timeoutMs || DEFAULT_CONFIG.timeoutMs;
  const endpoints = config.endpoints || [...DEFAULT_CONFIG.endpoints];
  const keepAlive = config.keepAlive !== undefined ? config.keepAlive : DEFAULT_CONFIG.keepAlive;
  const runId = config.runId || `w15-${Date.now()}`;

  const startedAt = new Date().toISOString();
  const summaries = [];

  for (const endpoint of endpoints) {
    const summary = await runEndpointLoadTest(baseUrl, endpoint, {
      requests,
      concurrency,
      timeoutMs,
      keepAlive,
      runId,
    });
    summaries.push(summary);
  }

  return {
    runId,
    startedAt,
    finishedAt: new Date().toISOString(),
    config: {
      baseUrl,
      requests,
      concurrency,
      timeoutMs,
      endpoints,
      keepAlive,
    },
    summaries,
  };
}

function fmtMs(val) {
  return val === null || val === undefined ? '-' : `${val.toFixed(2)} ms`;
}

function formatStatusMap(statusCounts) {
  const entries = Object.entries(statusCounts || {}).sort(([a], [b]) => Number(a) - Number(b));
  if (entries.length === 0) return '-';
  return entries.map(([code, count]) => `${code}: ${count}`).join(', ');
}

function formatNetworkErrorMap(networkErrors) {
  const entries = Object.entries(networkErrors || {});
  if (entries.length === 0) return '-';
  return entries.map(([code, count]) => `${code}: ${count}`).join(', ');
}

function formatMarkdownTable(report) {
  const lines = [];
  lines.push(`Run ID        : ${report.runId || '-'}`);
  lines.push(`Target URL    : ${report.config.baseUrl}`);
  lines.push(`Requests      : ${report.config.requests} per endpoint`);
  lines.push(`Concurrency   : ${report.config.concurrency}`);
  lines.push(`Timeout       : ${report.config.timeoutMs} ms`);
  lines.push(`Keep-Alive    : ${report.config.keepAlive ? 'Ya' : 'Tidak'}`);
  lines.push(`Waktu Mulai   : ${report.startedAt}`);
  lines.push(`Waktu Selesai : ${report.finishedAt}`);
  lines.push('');

  lines.push('### Tabel Hasil Load Testing');
  lines.push(
    '| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |'
  );
  lines.push('|---|---:|---:|---:|---:|---|');
  for (const s of report.summaries) {
    lines.push(
      `| \`${s.endpoint}\` | ${fmtMs(s.p50Ms)} | ${fmtMs(s.p95Ms)} | ${fmtMs(s.p99Ms)} | ${s.rps.toFixed(2)} | ${formatStatusMap(s.statusCounts)} |`
    );
  }

  lines.push('');
  lines.push('### Detail Metrik per Endpoint');
  lines.push(
    '| Endpoint | Requests | Concurrency | Berhasil | Gagal | 4xx | 5xx | Timeout | Net Err | Min | Avg | Max | Durasi Total |'
  );
  lines.push(
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|'
  );
  for (const s of report.summaries) {
    lines.push(
      `| \`${s.endpoint}\` | ${s.totalRequests} | ${s.concurrency} | ${s.successCount} | ${s.failedCount} | ${s.error4xx} | ${s.error5xx} | ${s.timeoutCount} | ${s.networkErrorCount} | ${fmtMs(s.minMs)} | ${fmtMs(s.avgMs)} | ${fmtMs(s.maxMs)} | ${fmtMs(s.totalDurationMs)} |`
    );
  }

  const total200 = report.summaries.reduce((sum, s) => sum + (s.statusCounts['200'] || 0), 0);
  const totalOther2xx3xx = report.summaries.reduce(
    (sum, s) => sum + Math.max(0, s.status2xx + s.status3xx - (s.statusCounts['200'] || 0)),
    0
  );
  const total4xx = report.summaries.reduce((sum, s) => sum + s.error4xx, 0);
  const total5xx = report.summaries.reduce((sum, s) => sum + s.error5xx, 0);
  const totalTimeout = report.summaries.reduce((sum, s) => sum + s.timeoutCount, 0);
  const totalNetworkError = report.summaries.reduce((sum, s) => sum + s.networkErrorCount, 0);
  const mergedNetErrors = {};
  for (const s of report.summaries) {
    for (const [code, count] of Object.entries(s.networkErrors || {})) {
      mergedNetErrors[code] = (mergedNetErrors[code] || 0) + count;
    }
  }

  lines.push('');
  lines.push('### Rekapitulasi Error');
  lines.push('| Status | Jumlah | Keterangan |');
  lines.push('|---|---:|---|');
  lines.push(`| 200 OK | ${total200} | Request berhasil. |`);
  if (totalOther2xx3xx > 0) {
    lines.push(`| 2xx/3xx lainnya | ${totalOther2xx3xx} | Request sukses/redirect selain 200 OK. |`);
  }
  lines.push(`| 4xx | ${total4xx} | Client error. |`);
  lines.push(`| 5xx | ${total5xx} | Server error. |`);
  lines.push(`| Timeout | ${totalTimeout} | Request melewati batas waktu (${report.config.timeoutMs} ms). |`);
  lines.push(
    `| Network Error | ${totalNetworkError} | Gagal terhubung / error socket (${formatNetworkErrorMap(mergedNetErrors)}). |`
  );

  return lines.join('\n');
}

function printHelp() {
  console.log(`
Penggunaan: node scripts/load-test.js [opsi]

Opsi (bisa juga lewat environment variable):
  --url <url>             Base URL server (env: LOAD_TEST_URL, default: http://localhost:3000)
  --requests, -n <num>    Total request per endpoint (env: LOAD_TEST_REQUESTS, default: 200)
  --concurrency, -c <num> Jumlah worker paralel (env: LOAD_TEST_CONCURRENCY, default: 20)
  --timeout, -t <ms>      Timeout per request dalam ms (env: LOAD_TEST_TIMEOUT_MS, default: 5000)
  --endpoints, -e <list>  Endpoint dipisah koma (env: LOAD_TEST_ENDPOINTS, default: /health,/)
  --run-id <id>           Prefix X-Request-Id untuk korelasi log (env: LOAD_TEST_RUN_ID)
  --no-keep-alive         Nonaktifkan HTTP Keep-Alive
  --json <path>           Simpan laporan hasil ke file JSON
  --help, -h              Tampilkan bantuan ini

Contoh:
  node scripts/load-test.js
  node scripts/load-test.js --url http://localhost:3000 -n 200 -c 20 -t 5000 -e /health,/,/api/status --run-id w15main
`);
}

async function main() {
  const config = parseArgs(process.argv.slice(2), process.env);
  if (config.help) {
    printHelp();
    return;
  }

  const report = await runLoadTest(config);
  console.log(formatMarkdownTable(report));

  if (config.jsonPath) {
    const absPath = path.resolve(config.jsonPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(`\nLaporan JSON disimpan ke: ${absPath}`);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[Load Test Error]:', err.message);
    process.exit(1);
  });
}

module.exports = {
  DEFAULT_CONFIG,
  parseArgs,
  calculatePercentile,
  sendSingleRequest,
  summarizeEndpointResults,
  runEndpointLoadTest,
  runLoadTest,
  formatMarkdownTable,
};

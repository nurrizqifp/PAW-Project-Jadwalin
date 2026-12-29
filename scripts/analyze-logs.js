'use strict';

const fs = require('fs');
const path = require('path');
const { calculatePercentile } = require('./load-test');

const DEFAULT_LOG_FILE = path.join('logs', 'logger.md');

function parseArgs(argv = []) {
  const config = {
    filePath: DEFAULT_LOG_FILE,
    requestIdPrefix: null,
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
    } else if (arg === '--file' || arg === '-f') {
      config.filePath = next();
    } else if (arg.startsWith('--file=')) {
      config.filePath = arg.slice('--file='.length);
    } else if (arg === '--request-id-prefix' || arg === '-p') {
      config.requestIdPrefix = next();
    } else if (arg.startsWith('--request-id-prefix=')) {
      config.requestIdPrefix = arg.slice('--request-id-prefix='.length);
    } else {
      throw new Error(`Opsi tidak dikenal: "${arg}". Gunakan --help untuk panduan.`);
    }
  }

  return config;
}

function splitMarkdownRow(line) {
  const trimmed = String(line || '').trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) {
    return null;
  }
  return trimmed
    .slice(1, -1)
    .split('|')
    .map((cell) => cell.trim());
}

function isSeparatorRow(cells) {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isHeaderRow(cells) {
  const joined = cells.map((c) => c.toLowerCase()).join('|');
  return joined.includes('waktu') && joined.includes('method') && joined.includes('status');
}

function parseDurationMs(raw) {
  const match = String(raw || '').match(/([\d.]+)\s*ms/i);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) ? val : null;
}

function parseLogLine(line) {
  const cells = splitMarkdownRow(line);
  if (!cells || isSeparatorRow(cells) || isHeaderRow(cells)) {
    return null;
  }

  if (cells.length === 7) {
    const [waktu, requestId, method, url, statusRaw, durationRaw, ip] = cells;
    const statusCode = Number(statusRaw);
    const durationMs = parseDurationMs(durationRaw);
    if (!Number.isInteger(statusCode)) return null;
    return {
      columnCount: 7,
      waktu,
      requestId,
      method,
      url,
      statusCode,
      durationMs,
      ip,
    };
  }

  if (cells.length === 6) {
    const [waktu, method, url, statusRaw, durationRaw, ip] = cells;
    const statusCode = Number(statusRaw);
    const durationMs = parseDurationMs(durationRaw);
    if (!Number.isInteger(statusCode)) return null;
    return {
      columnCount: 6,
      waktu,
      requestId: null,
      method,
      url,
      statusCode,
      durationMs,
      ip,
    };
  }

  return null;
}

function analyzeLogContent(content, { requestIdPrefix = null } = {}) {
  const lines = String(content || '').split(/\r?\n/);
  let headerColumns = null;
  let totalRows = 0;
  let formatMismatchCount = 0;
  let legacy6ColRows = 0;
  let week15SevenColRows = 0;

  const matchedEntries = [];

  for (const line of lines) {
    const cells = splitMarkdownRow(line);
    if (!cells || isSeparatorRow(cells)) continue;
    if (isHeaderRow(cells)) {
      if (headerColumns === null) {
        headerColumns = cells.length;
      }
      continue;
    }

    const entry = parseLogLine(line);
    if (!entry) continue;

    totalRows += 1;
    if (entry.columnCount === 6) legacy6ColRows += 1;
    if (entry.columnCount === 7) week15SevenColRows += 1;
    if (headerColumns !== null && entry.columnCount !== headerColumns) {
      formatMismatchCount += 1;
    }

    if (requestIdPrefix) {
      if (entry.requestId && entry.requestId.startsWith(requestIdPrefix)) {
        matchedEntries.push(entry);
      }
    } else {
      matchedEntries.push(entry);
    }
  }

  let status2xx = 0;
  let status3xx = 0;
  let error4xx = 0;
  let error5xx = 0;
  let failedRows = 0;
  const statusCounts = {};
  const perEndpointMap = new Map();
  const recurringErrorsMap = new Map();

  for (const entry of matchedEntries) {
    const codeKey = String(entry.statusCode);
    statusCounts[codeKey] = (statusCounts[codeKey] || 0) + 1;

    if (entry.statusCode >= 200 && entry.statusCode < 300) {
      status2xx += 1;
    } else if (entry.statusCode >= 300 && entry.statusCode < 400) {
      status3xx += 1;
    } else if (entry.statusCode >= 400 && entry.statusCode < 500) {
      error4xx += 1;
      failedRows += 1;
    } else if (entry.statusCode >= 500 && entry.statusCode < 600) {
      error5xx += 1;
      failedRows += 1;
    }

    const endpointKey = `${entry.method} ${entry.url}`;
    if (!perEndpointMap.has(endpointKey)) {
      perEndpointMap.set(endpointKey, {
        endpoint: endpointKey,
        count: 0,
        successCount: 0,
        error4xx: 0,
        error5xx: 0,
        durations: [],
      });
    }
    const ep = perEndpointMap.get(endpointKey);
    ep.count += 1;
    if (entry.statusCode >= 200 && entry.statusCode < 400) ep.successCount += 1;
    if (entry.statusCode >= 400 && entry.statusCode < 500) ep.error4xx += 1;
    if (entry.statusCode >= 500 && entry.statusCode < 600) ep.error5xx += 1;
    if (entry.durationMs !== null) ep.durations.push(entry.durationMs);

    if (entry.statusCode >= 400) {
      const errKey = `${entry.method} ${entry.url} [${entry.statusCode}]`;
      recurringErrorsMap.set(errKey, (recurringErrorsMap.get(errKey) || 0) + 1);
    }
  }

  const perEndpoint = Array.from(perEndpointMap.values())
    .map((ep) => {
      const n = ep.durations.length;
      return {
        endpoint: ep.endpoint,
        count: ep.count,
        successCount: ep.successCount,
        error4xx: ep.error4xx,
        error5xx: ep.error5xx,
        minMs: n > 0 ? Number(Math.min(...ep.durations).toFixed(2)) : null,
        avgMs: n > 0 ? Number((ep.durations.reduce((a, b) => a + b, 0) / n).toFixed(2)) : null,
        p50Ms: calculatePercentile(ep.durations, 50),
        p95Ms: calculatePercentile(ep.durations, 95),
        p99Ms: calculatePercentile(ep.durations, 99),
        maxMs: n > 0 ? Number(Math.max(...ep.durations).toFixed(2)) : null,
      };
    })
    .sort((a, b) => b.count - a.count);

  const recurringErrors = Array.from(recurringErrorsMap.entries())
    .map(([signature, count]) => ({ signature, count }))
    .sort((a, b) => b.count - a.count);

  return {
    requestIdPrefix,
    headerColumns,
    totalRows,
    matchedRows: matchedEntries.length,
    legacy6ColRows,
    week15SevenColRows,
    formatMismatchCount,
    status2xx,
    status3xx,
    error4xx,
    error5xx,
    failedRows,
    statusCounts,
    perEndpoint,
    recurringErrors,
  };
}

function fmtMs(val) {
  return val === null || val === undefined ? '-' : `${val.toFixed(2)} ms`;
}

function formatLogAnalysisMarkdown(analysis, filePath) {
  const lines = [];
  lines.push(`File Log         : ${filePath}`);
  lines.push(`Filter Prefix    : ${analysis.requestIdPrefix || '(semua entri)'}`);
  lines.push(`Kolom Header     : ${analysis.headerColumns !== null ? analysis.headerColumns : '-'}`);
  lines.push(`Total Baris Log  : ${analysis.totalRows} (6 kolom lama: ${analysis.legacy6ColRows}, 7 kolom Week 15: ${analysis.week15SevenColRows}, mismatch header: ${analysis.formatMismatchCount})`);
  lines.push(`Baris Dianalisis : ${analysis.matchedRows}`);
  lines.push('');

  const statusEntries = Object.entries(analysis.statusCounts).sort(([a], [b]) => Number(a) - Number(b));
  lines.push('### Ringkasan Status HTTP (Log Server)');
  lines.push('| Kategori | Jumlah |');
  lines.push('|---|---:|');
  lines.push(`| 2xx (Sukses) | ${analysis.status2xx} |`);
  lines.push(`| 3xx (Redirect) | ${analysis.status3xx} |`);
  lines.push(`| 4xx (Client Error) | ${analysis.error4xx} |`);
  lines.push(`| 5xx (Server Error) | ${analysis.error5xx} |`);
  lines.push(`| Total Gagal (>=400) | ${analysis.failedRows} |`);
  if (statusEntries.length > 0) {
    lines.push('');
    lines.push(`Distribusi Kode Status: ${statusEntries.map(([code, count]) => `${code}: ${count}`).join(', ')}`);
  }

  lines.push('');
  lines.push('### Durasi Handler Sisi Server per Endpoint');
  lines.push('| Endpoint | Jumlah | Sukses | 4xx | 5xx | Min | Avg | p50 | p95 | p99 | Max |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const ep of analysis.perEndpoint) {
    lines.push(
      `| \`${ep.endpoint}\` | ${ep.count} | ${ep.successCount} | ${ep.error4xx} | ${ep.error5xx} | ${fmtMs(ep.minMs)} | ${fmtMs(ep.avgMs)} | ${fmtMs(ep.p50Ms)} | ${fmtMs(ep.p95Ms)} | ${fmtMs(ep.p99Ms)} | ${fmtMs(ep.maxMs)} |`
    );
  }

  lines.push('');
  lines.push('### Error Berulang (4xx / 5xx)');
  if (analysis.recurringErrors.length === 0) {
    lines.push('- Tidak ditemukan error 4xx maupun 5xx pada baris log yang dianalisis.');
  } else {
    lines.push('| Signature (Method URL [Status]) | Jumlah |');
    lines.push('|---|---:|');
    for (const err of analysis.recurringErrors.slice(0, 15)) {
      lines.push(`| \`${err.signature}\` | ${err.count} |`);
    }
  }

  return lines.join('\n');
}

function printHelp() {
  console.log(`
Penggunaan: node scripts/analyze-logs.js [opsi]

Opsi:
  --file, -f <path>               Lokasi file log Markdown (default: logs/logger.md)
  --request-id-prefix, -p <pref>  Filter entri berdasarkan prefix Request ID
  --help, -h                      Tampilkan bantuan ini

Contoh:
  node scripts/analyze-logs.js --file logs/logger.md --request-id-prefix w15main
`);
}

function main() {
  const config = parseArgs(process.argv.slice(2));
  if (config.help) {
    printHelp();
    return;
  }

  const absPath = path.resolve(config.filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`File log tidak ditemukan: ${absPath}`);
  }

  const content = fs.readFileSync(absPath, 'utf8');
  const analysis = analyzeLogContent(content, {
    requestIdPrefix: config.requestIdPrefix,
  });
  console.log(formatLogAnalysisMarkdown(analysis, config.filePath));
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error('[Analyze Logs Error]:', err.message);
    process.exit(1);
  }
}

module.exports = {
  parseArgs,
  parseLogLine,
  analyzeLogContent,
  formatLogAnalysisMarkdown,
};

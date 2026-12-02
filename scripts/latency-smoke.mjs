const baseUrl = (process.argv[2] ?? "https://api.legafetch.com").replace(/\/$/, "");
const count = Number(process.argv[3] ?? 20);
const concurrency = Number(process.argv[4] ?? 5);

if (!Number.isInteger(count) || count < 1 || !Number.isInteger(concurrency) || concurrency < 1) {
  throw new Error("usage: node scripts/latency-smoke.mjs <url> [count] [concurrency]");
}

const samples = [];
let failures = 0;
let next = 0;

async function worker() {
  while (true) {
    const index = next++;
    if (index >= count) return;
    const started = performance.now();
    try {
      const response = await fetch(`${baseUrl}/ready`, { signal: AbortSignal.timeout(15_000) });
      if (!response.ok) failures++;
    } catch {
      failures++;
    } finally {
      samples.push(performance.now() - started);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(concurrency, count) }, worker));
samples.sort((a, b) => a - b);
const percentile = (fraction) => samples[Math.min(samples.length - 1, Math.ceil(samples.length * fraction) - 1)];
const round = (value) => Math.round(value * 100) / 100;

console.log(JSON.stringify({
  url: `${baseUrl}/ready`,
  requests: count,
  concurrency,
  failures,
  p50_ms: round(percentile(0.5)),
  p95_ms: round(percentile(0.95)),
  max_ms: round(samples.at(-1)),
}, null, 2));

if (failures > 0) process.exit(1);

process.env.DATA_DIR = require('os').tmpdir() + '/nivaran-security-' + process.pid;

const test = require('node:test');
const assert = require('node:assert/strict');
const { server, rateLimited } = require('../server.js');

let base;
let adminToken;

test.before(async () => {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, resolve);
  });
  base = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(base + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@nivaran.demo', password: 'Demo@1234' })
  });
  assert.equal(response.status, 200);
  adminToken = (await response.json()).token;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  require('fs').rmSync(process.env.DATA_DIR, { recursive: true, force: true });
});

const json = (path, body, headers = {}) => fetch(base + path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body
});

test('rejects malformed JSON with a client error', async () => {
  const response = await json('/api/login', '{not-json');
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /Invalid JSON/);
});

test('rejects JSON primitives and arrays instead of request objects', async () => {
  for (const body of ['null', '[]', '"text"', '42']) {
    const response = await json('/api/login', body);
    assert.equal(response.status, 400, body);
  }
});

test('rejects oversized request bodies before route processing', async () => {
  const response = await json('/api/login', 'x'.repeat(5 * 1024 * 1024 + 1));
  assert.equal(response.status, 413);
});

test('rejects missing, malformed and tampered bearer tokens', async () => {
  const missing = await fetch(base + '/api/summary');
  assert.equal(missing.status, 401);

  const malformed = await fetch(base + '/api/summary', {
    headers: { Authorization: 'Basic ' + adminToken }
  });
  assert.equal(malformed.status, 401);

  const parts = adminToken.split('.');
  parts[1] = (parts[1][0] === 'a' ? 'b' : 'a') + parts[1].slice(1);
  const tampered = await fetch(base + '/api/summary', {
    headers: { Authorization: 'Bearer ' + parts.join('.') }
  });
  assert.equal(tampered.status, 401);
});

test('rejects unknown API routes without leaking server details', async () => {
  const response = await fetch(base + '/api/not-a-real-route');
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Not found' });
});

test('applies security headers to HTML, health and error responses', async () => {
  for (const path of ['/', '/api/health', '/api/not-a-real-route']) {
    const response = await fetch(base + path);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
  }
});

test('health endpoint is public and returns a stable service contract', async () => {
  const response = await fetch(base + '/api/health');
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.ok, true);
  assert.equal(typeof payload.gemini, 'boolean');
  assert.equal(payload.storage, 'local-json-file');
});

test('rejects non-JSON content types for request bodies', async () => {
  const response = await fetch(base + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: '{}'
  });
  assert.equal(response.status, 415);
});
test('HTTP server applies bounded request, header and keep-alive limits', () => {
  assert.equal(server.requestTimeout, 30_000);
  assert.equal(server.headersTimeout, 10_000);
  assert.equal(server.keepAliveTimeout, 5_000);
  assert.equal(server.maxHeadersCount, 100);
  assert.equal(server.maxRequestsPerSocket, 1_000);
});

test('signup rate limit blocks repeated attempts from one client', async () => {
  const attempts = [];
  for (let i = 0; i < 6; i++) {
    attempts.push(await json('/api/signup', JSON.stringify({
      name: 'Rate Test', email: 'rate-' + i + '@example.test', password: 'StrongPass123'
    })));
  }
  assert.deepEqual(attempts.map(response => response.status), [200, 200, 200, 200, 200, 429]);
});


test('login rejects overlong credentials before password hashing', async () => {
  const response = await json('/api/login', JSON.stringify({
    email: 'admin@nivaran.demo', password: 'x'.repeat(129)
  }));
  assert.equal(response.status, 400);
});

test('rate limiter keeps its in-memory key table bounded', () => {
  const limiter = new Map();
  assert.equal(rateLimited(limiter, 'first-client', 5, 60_000), false);
  for (let i = 0; i < 6_000; i++) {
    rateLimited(limiter, 'unique-client-' + i, 5, 60_000);
  }
  assert.ok(limiter.size <= 5_000);
});

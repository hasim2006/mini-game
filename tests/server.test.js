const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const server = require('../backend/server');

function request(port, method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, headers: res.headers, body: data ? JSON.parse(data) : null });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('mini-game API health, CORS allowlist, validation, and 404', async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const health = await request(port, 'GET', '/health', null, { Origin: 'https://evil.example' });
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'healthy');
    assert.equal(health.headers['access-control-allow-origin'], undefined);

    const allowed = await request(port, 'GET', '/health', null, { Origin: 'https://mini-game-arcade-tan.vercel.app' });
    assert.equal(allowed.headers['access-control-allow-origin'], 'https://mini-game-arcade-tan.vercel.app');

    const badSession = await request(port, 'POST', '/api/sessions', { gameId: 'fruit-slice' });
    assert.equal(badSession.status, 400);

    const goodSession = await request(port, 'POST', '/api/sessions', { gameId: 'fruit-slice', score: 120 });
    assert.equal(goodSession.status, 201);
    assert.equal(goodSession.body.success, true);

    const missing = await request(port, 'GET', '/does-not-exist');
    assert.equal(missing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

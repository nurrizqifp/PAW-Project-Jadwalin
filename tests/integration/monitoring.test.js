const request = require('supertest');
const app = require('../../app');

describe('Request monitoring', () => {
  it('generates X-Request-Id when header is missing', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('preserves valid X-Request-Id', async () => {
    const response = await request(app)
      .get('/health')
      .set('X-Request-Id', 'logger-test-001');

    expect(response.status).toBe(200);
    expect(response.headers['x-request-id']).toBe('logger-test-001');
  });

  it('returns health payload', async () => {
    const response = await request(app).get('/health');

    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('jadwalin');
    expect(typeof response.body.uptimeDetik).toBe('number');
  });

  it('logs request ID on API 404 response', async () => {
    const response = await request(app)
      .get('/api/not-found')
      .set('X-Request-Id', 'logger-test-404');

    expect(response.status).toBe(404);
    expect(response.headers['x-request-id']).toBe('logger-test-404');
    expect(response.body.sukses).toBe(false);
  });
});
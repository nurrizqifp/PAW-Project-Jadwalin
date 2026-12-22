const { verifyToken, optionalAuth } = require('../../../middlewares/auth');
const { createAuthToken } = require('../../fixtures/users');

function createMockRes() {
  const res = {
    locals: {},
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    redirect: vi.fn().mockReturnThis(),
    clearCookie: vi.fn().mockReturnThis(),
    cookie: vi.fn().mockReturnThis(),
  };
  return res;
}

describe('auth Middleware — Unit Tests', () => {
  it('verifyToken menolak request /api tanpa token dengan HTTP 401', () => {
    const req = { originalUrl: '/api/master', headers: {}, cookies: {}, query: {} };
    const res = createMockRes();
    const next = vi.fn();

    verifyToken(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ sukses: false }));
  });

  it('verifyToken mengarahkan request halaman web tanpa token ke /login', () => {
    const req = { originalUrl: '/admin/dashboard', headers: {}, cookies: {}, query: {} };
    const res = createMockRes();
    const next = vi.fn();

    verifyToken(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.clearCookie).toHaveBeenCalled();
    expect(res.redirect).toHaveBeenCalledWith('/login');
  });

  it('verifyToken meloloskan Bearer token yang valid dan mengisi req.user', () => {
    const token = createAuthToken('admin');
    const req = {
      originalUrl: '/api/master',
      headers: { authorization: `Bearer ${token}` },
      cookies: {},
      query: {},
    };
    const res = createMockRes();
    const next = vi.fn();

    verifyToken(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user.role).toBe('admin');
    expect(req.user.username).toBe('rina');
  });

  it('verifyToken menolak token yang tidak valid dengan HTTP 401', () => {
    const req = {
      originalUrl: '/api/master',
      headers: { authorization: 'Bearer token.palsu.invalid' },
      cookies: {},
      query: {},
    };
    const res = createMockRes();
    const next = vi.fn();

    verifyToken(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('optionalAuth tetap memanggil next() meski tanpa token', () => {
    const req = { originalUrl: '/', headers: {}, cookies: {}, query: {} };
    const res = createMockRes();
    const next = vi.fn();

    optionalAuth(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toBeUndefined();
  });
});

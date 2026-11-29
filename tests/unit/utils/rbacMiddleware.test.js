const { authorizeRole } = require('../../../middlewares/rbac');

function createMockRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    render: vi.fn().mockReturnThis(),
    redirect: vi.fn().mockReturnThis(),
  };
}

describe('rbac Middleware — Unit Tests', () => {
  it('mengembalikan 401 pada endpoint /api bila req.user tidak ada', () => {
    const middleware = authorizeRole('admin');
    const req = { originalUrl: '/api/generate' };
    const res = createMockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('mengembalikan 403 pada endpoint /api bila peran user tidak diizinkan', () => {
    const middleware = authorizeRole('admin');
    const req = { originalUrl: '/api/generate', user: { role: 'mahasiswa' } };
    const res = createMockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ sukses: false }));
  });

  it('memanggil next() apabila peran user termasuk dalam daftar yang diizinkan', () => {
    const middleware = authorizeRole('mahasiswa', 'admin');
    const req = { originalUrl: '/api/jadwal/prakrs', user: { role: 'mahasiswa' } };
    const res = createMockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});

const authController = require('../../../controllers/authController');
const { User, Mahasiswa } = require('../../../models');

function createMockRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    cookie: vi.fn().mockReturnThis(),
    clearCookie: vi.fn().mockReturnThis(),
  };
}

describe('authController — Unit Tests', () => {
  it('login mengembalikan 400 apabila format username/password tidak valid (Zod)', async () => {
    const req = { body: { username: 'ab', password: '123' } };
    const res = createMockRes();

    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ sukses: false }));
  });

  it('login mengembalikan 401 apabila user tidak ditemukan di database', async () => {
    vi.spyOn(User, 'findOne').mockResolvedValueOnce(null);
    const req = { body: { username: '20240140999', password: 'password123' } };
    const res = createMockRes();

    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ sukses: false, pesan: 'Username atau kata sandi tidak sesuai.' })
    );
  });

  it('login mengembalikan 401 apabila kata sandi salah', async () => {
    vi.spyOn(User, 'findOne').mockResolvedValueOnce({
      id: 3,
      username: '20240140056',
      role: 'mahasiswa',
      ref_id: 10,
      validPassword: vi.fn().mockResolvedValueOnce(false),
    });

    const req = { body: { username: '20240140056', password: 'salahpassword' } };
    const res = createMockRes();

    await authController.login(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('login mengembalikan 200 dan cookie jwt ketika kredensial valid', async () => {
    vi.spyOn(User, 'findOne').mockResolvedValueOnce({
      id: 3,
      username: '20240140056',
      role: 'mahasiswa',
      ref_id: 10,
      validPassword: vi.fn().mockResolvedValueOnce(true),
    });
    vi.spyOn(Mahasiswa, 'findByPk').mockResolvedValueOnce({
      id: 10,
      nama: 'Nur Rizqi Febriansyah Putra',
    });

    const req = { body: { username: '20240140056', password: 'password123' } };
    const res = createMockRes();

    await authController.login(req, res);

    expect(res.cookie).toHaveBeenCalledWith('jwt', expect.any(String), expect.any(Object));
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        sukses: true,
        data: {
          user: expect.objectContaining({
            username: '20240140056',
            nama: 'Nur Rizqi Febriansyah Putra',
            role: 'mahasiswa',
          }),
        },
      })
    );
  });
});

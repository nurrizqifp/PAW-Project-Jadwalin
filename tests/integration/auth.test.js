const request = require('supertest');
const app = require('../../app');
const db = require('../../models');
const { createAuthToken } = require('../fixtures/users');

describe('Integration: /api/auth (Login, Me, Logout)', () => {
  it('POST /api/auth/login mengembalikan 400 bila validasi input gagal', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'a', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.sukses).toBe(false);
  });

  it('POST /api/auth/login mengembalikan 401 bila user tidak ditemukan', async () => {
    vi.spyOn(db.User, 'findOne').mockResolvedValueOnce(null);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'tidakada', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body.sukses).toBe(false);
  });

  it('POST /api/auth/login mengembalikan 200 dan cookie jwt bila kredensial valid', async () => {
    vi.spyOn(db.User, 'findOne').mockResolvedValueOnce({
      id: 3,
      username: '20240140056',
      role: 'mahasiswa',
      ref_id: 10,
      validPassword: vi.fn().mockResolvedValueOnce(true),
    });
    vi.spyOn(db.Mahasiswa, 'findByPk').mockResolvedValueOnce({
      id: 10,
      nama: 'Nur Rizqi Febriansyah Putra',
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: '20240140056', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(res.body.data.user.username).toBe('20240140056');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('GET /api/auth/me mengembalikan 401 tanpa token dan 200 dengan token valid', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    vi.spyOn(db.Mahasiswa, 'findByPk').mockResolvedValueOnce({
      id: 10,
      nim: '20240140056',
      nama: 'Nur Rizqi Febriansyah Putra',
    });

    const token = createAuthToken('mahasiswa');
    const auth = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(auth.status).toBe(200);
    expect(auth.body.sukses).toBe(true);
    expect(auth.body.data.user.role).toBe('mahasiswa');
  });

  it('POST /api/auth/logout mengembalikan 200 saat user terautentikasi', async () => {
    const token = createAuthToken('admin');
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
  });
});

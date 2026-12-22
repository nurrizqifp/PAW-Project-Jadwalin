const request = require('supertest');
const app = require('../../app');
const db = require('../../models');
const { createAuthToken } = require('../fixtures/users');

describe('Integration: /api/status & /api/jadwal', () => {
  it('GET /api/status mengembalikan status kesehatan sistem', async () => {
    const res = await request(app).get('/api/status');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('totalKonflik');
    expect(res.body).toHaveProperty('zeroClash');
  });

  it('GET /api/jadwal mengembalikan daftar jadwal perkuliahan', async () => {
    const res = await request(app).get('/api/jadwal');

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('POST /api/jadwal/prakrs menolak request tanpa login (401) dan role dosen (403)', async () => {
    const noAuth = await request(app)
      .post('/api/jadwal/prakrs')
      .send({ semester: 5, kodeMatkulList: ['TI501'] });
    expect(noAuth.status).toBe(401);

    const dosenToken = createAuthToken('dosen');
    const forbidden = await request(app)
      .post('/api/jadwal/prakrs')
      .set('Authorization', `Bearer ${dosenToken}`)
      .send({ semester: 5, kodeMatkulList: ['TI501'] });
    expect(forbidden.status).toBe(403);
  });

  it('POST /api/jadwal/prakrs berhasil menyusun rekomendasi ketika periode terbuka', async () => {
    vi.spyOn(db.PeriodeJadwal, 'findAll').mockResolvedValueOnce([
      {
        id: 1,
        nama: 'Ganjil 2026/2027',
        semester_tipe: 'Ganjil',
        tahun_akademik: '2026/2027',
        status: 'Terpublikasi',
        published_at: new Date('2099-12-31T12:00:00Z'),
      },
    ]);

    const mhsToken = createAuthToken('mahasiswa');
    const res = await request(app)
      .post('/api/jadwal/prakrs')
      .set('Authorization', `Bearer ${mhsToken}`)
      .send({
        semester: 5,
        angkatan: 2024,
        nama: 'Nur Rizqi',
        nimSuffix: '056',
        prefKelas: 'A',
        kodeMatkulList: ['TI501'],
      });

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(Array.isArray(res.body.rekomendasiSesi)).toBe(true);
  });

  it('POST /api/jadwal/publish menolak non-admin dengan HTTP 403', async () => {
    const mhsToken = createAuthToken('mahasiswa');
    const res = await request(app)
      .post('/api/jadwal/publish')
      .set('Authorization', `Bearer ${mhsToken}`);

    expect(res.status).toBe(403);
    expect(res.body.sukses).toBe(false);
  });
});

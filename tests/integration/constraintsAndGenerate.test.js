const request = require('supertest');
const app = require('../../app');
const db = require('../../models');
const aiSolverService = require('../../services/aiSolverService');
const { createAuthToken } = require('../fixtures/users');
const { sampleDosen, sampleRuangan, sampleMatkul, validJadwalSample } = require('../fixtures/jadwal');

describe('Integration: /api/constraints & /api/generate', () => {
  it('GET /api/constraints hanya dapat diakses oleh admin (401/403 untuk non-admin)', async () => {
    const unauth = await request(app).get('/api/constraints');
    expect(unauth.status).toBe(401);

    const mhsToken = createAuthToken('mahasiswa');
    const forbidden = await request(app)
      .get('/api/constraints')
      .set('Authorization', `Bearer ${mhsToken}`);
    expect(forbidden.status).toBe(403);

    const adminToken = createAuthToken('admin');
    const ok = await request(app)
      .get('/api/constraints')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.sukses).toBe(true);
  });

  it('POST /api/generate menolak non-admin dengan HTTP 403', async () => {
    const dosenToken = createAuthToken('dosen');
    const res = await request(app)
      .post('/api/generate')
      .set('Authorization', `Bearer ${dosenToken}`)
      .send({});

    expect(res.status).toBe(403);
  });

  it('POST /api/generate menjalankan AI Solver untuk admin dengan data master mock', async () => {
    vi.spyOn(db.sequelize, 'transaction').mockImplementationOnce(async () => ({
      commit: vi.fn(),
      rollback: vi.fn(),
    }));
    vi.spyOn(db.PeriodeJadwal, 'findOne').mockResolvedValueOnce(null);

    const solverSpy = vi.spyOn(aiSolverService, 'generateSchedule').mockResolvedValueOnce({
      sukses: true,
      source: 'local-fallback',
      model: 'deterministic-fallback',
      fallbackReason: null,
      jadwal: validJadwalSample,
      evaluasi: {
        totalSesi: 2,
        pelanggaranHardConstraint: 0,
        persenPreferensiDosenTerpenuhi: 100,
        persenLabMatching: 100,
        durasiGenerateDetik: 0.12,
      },
      konflik: [],
      timestamp: new Date().toISOString(),
    });

    const adminToken = createAuthToken('admin');
    const res = await request(app)
      .post('/api/generate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        dosen: sampleDosen,
        ruangan: sampleRuangan,
        mataKuliah: sampleMatkul,
      });

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(solverSpy).toHaveBeenCalledTimes(1);
    expect(res.body.result.jadwal).toHaveLength(2);
    expect(res.body.result.evaluasi.pelanggaranHardConstraint).toBe(0);
  });
});

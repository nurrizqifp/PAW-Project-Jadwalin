const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../../app');
const db = require('../../models');
const { createAuthToken } = require('../fixtures/users');

describe('Week 15 Refactoring Sesi 1 — Security, Error Handling & Deduplication', () => {
  describe('CR-01: Dev Role Switch Guard & Anti-IDOR Preferensi Dosen', () => {
    const originalFlag = process.env.ALLOW_DEV_ROLE_SWITCH;

    afterEach(() => {
      if (originalFlag === undefined) {
        delete process.env.ALLOW_DEV_ROLE_SWITCH;
      } else {
        process.env.ALLOW_DEV_ROLE_SWITCH = originalFlag;
      }
    });

    it('menolak ?asRole=admin dengan 401 saat ALLOW_DEV_ROLE_SWITCH tidak diaktifkan', async () => {
      delete process.env.ALLOW_DEV_ROLE_SWITCH;
      const res = await request(app).get('/api/master?asRole=admin');
      expect(res.status).toBe(401);
      expect(res.body.sukses).toBe(false);
    });

    it('mengizinkan ?asRole=admin hanya saat ALLOW_DEV_ROLE_SWITCH=true', async () => {
      process.env.ALLOW_DEV_ROLE_SWITCH = 'true';
      const res = await request(app).get('/api/master?asRole=admin');
      expect(res.status).toBe(200);
      expect(res.body.sukses).toBe(true);
    });

    it('menolak dosen mengubah preferensi dosen lain (IDOR POST) dengan 403', async () => {
      const dosenToken = createAuthToken('dosen', { refId: 1 });
      const res = await request(app)
        .post('/api/constraints/preferensi')
        .set('Authorization', `Bearer ${dosenToken}`)
        .send({ dosenId: 2, hariOff: 'Kamis', alasan: 'Percobaan ubah data dosen lain' });

      expect(res.status).toBe(403);
      expect(res.body.sukses).toBe(false);
    });

    it('menolak dosen menghapus preferensi dosen lain (IDOR DELETE) dengan 403', async () => {
      vi.spyOn(db.ConstraintSoft, 'findByPk').mockResolvedValueOnce({
        id: 99,
        dosen_id: 2,
        destroy: vi.fn(),
      });

      const dosenToken = createAuthToken('dosen', { refId: 1 });
      const res = await request(app)
        .delete('/api/constraints/preferensi/99')
        .set('Authorization', `Bearer ${dosenToken}`);

      expect(res.status).toBe(403);
      expect(res.body.sukses).toBe(false);
    });
  });

  describe('CR-02: Pencegahan DOM-Based XSS pada Toast Frontend', () => {
    it('toast.show menggunakan textContent dan whitelist STYLES tanpa innerHTML untuk message', () => {
      const appJsPath = path.join(__dirname, '..', '..', 'public', 'js', 'app.js');
      const content = fs.readFileSync(appJsPath, 'utf8');
      expect(content).toContain('textSpan.textContent = String(message ?? \'\')');
      expect(content).not.toMatch(/toast\.innerHTML\s*=/);
      expect(content).not.toContain('${message}');
      expect(content).toContain('Object.prototype.hasOwnProperty.call(this.STYLES, type)');
    });
  });

  describe('CR-04: Validasi Parameter :id, Null Guard & Penanganan Error FK', () => {
    it('menolak parameter :id tidak valid pada DELETE dengan 400', async () => {
      const adminToken = createAuthToken('admin');
      const nonNumeric = await request(app)
        .delete('/api/master/matkul/abc')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(nonNumeric.status).toBe(400);
      expect(nonNumeric.body.sukses).toBe(false);

      const zeroId = await request(app)
        .delete('/api/master/ruangan/0')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(zeroId.status).toBe(400);
      expect(zeroId.body.sukses).toBe(false);
    });

    it('memetakan SequelizeForeignKeyConstraintError ke 409 tanpa membocorkan detail SQL mentah', async () => {
      const fkErr = new Error('DETAIL: Key (id)=(5) is still referenced from table "jadwal_sesis"');
      fkErr.name = 'SequelizeForeignKeyConstraintError';
      vi.spyOn(db.MataKuliah, 'destroy').mockRejectedValueOnce(fkErr);

      const adminToken = createAuthToken('admin');
      const res = await request(app)
        .delete('/api/master/matkul/5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(409);
      expect(res.body.sukses).toBe(false);
      expect(res.body.pesan).not.toContain('DETAIL:');
      expect(res.body.pesan).not.toContain('jadwal_sesis');
    });

    it('mengembalikan 404 (bukan TypeError/500) jika data dosen tidak ditemukan pada simpanPreferensiDosen', async () => {
      vi.spyOn(db.Dosen, 'findOne').mockResolvedValueOnce(null);

      const adminToken = createAuthToken('admin');
      const res = await request(app)
        .post('/api/constraints/preferensi')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ hariOff: 'Jumat', alasan: 'Riset laboratorium mingguan' });

      expect(res.status).toBe(404);
      expect(res.body.sukses).toBe(false);
    });
  });

  describe('CR-03: Backup Postgres Tunggal & SQL Escaping', () => {
    it('GET /api/admin/backup-postgres mengembalikan SQL valid dengan BEGIN dan COMMIT', async () => {
      const adminToken = createAuthToken('admin');
      const res = await request(app)
        .get('/api/admin/backup-postgres')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('application/sql');
      expect(res.text).toContain('BEGIN;');
      expect(res.text).toContain('COMMIT;');
    });
  });
});

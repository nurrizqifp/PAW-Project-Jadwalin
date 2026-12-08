const request = require('supertest');
const ejs = require('ejs');
const app = require('../../app');
const db = require('../../models');
const notifikasiService = require('../../services/notifikasiService');
const { sanitizeText, escapeHtml } = require('../../utils/sanitize');
const { createAuthToken } = require('../fixtures/users');

describe('Week 12 Security Testing (Validation, Sanitization, Escaping, SQLi, XSS/CSP)', () => {
  describe('1. Validasi Input Server-Side', () => {
    it('menolak angka sangat besar, field kosong, dan tipe data salah pada POST /api/master', async () => {
      const adminToken = createAuthToken('admin');

      const hugeNumber = await request(app)
        .post('/api/master')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ kategori: 'ruangan', kode: 'F6.999', nama: 'Ruang Uji', tipe: 'Teori', kapasitas: 99999999 });
      expect(hugeNumber.status).toBe(400);
      expect(hugeNumber.body.sukses).toBe(false);

      const missingField = await request(app)
        .post('/api/master')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ kategori: 'dosen', inisial: 'RZ', bebanSks: 12 });
      expect(missingField.status).toBe(400);
      expect(missingField.body.sukses).toBe(false);

      const wrongType = await request(app)
        .post('/api/master')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ kategori: 'matkul', kode: 'TI999', nama: 'Uji Tipe', sks: 'tiga', semester: 'lima', jenis: 'Teori' });
      expect(wrongType.status).toBe(400);
      expect(wrongType.body.sukses).toBe(false);
    });

    it('menolak input kosong pada POST /api/auth/login', async () => {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
      expect(res.body.sukses).toBe(false);
    });
  });

  describe('2. Sanitasi Input', () => {
    it('menghapus spasi berlebih dan tag HTML berbahaya melalui sanitizeText', () => {
      expect(sanitizeText('  Rizki Ramadan  ')).toBe('Rizki Ramadan');
      expect(sanitizeText('<b>tes</b>')).toBe('tes');
      expect(sanitizeText("<script>alert('XSS')</script> Riset AI")).toBe("alert('XSS') Riset AI");
      expect(escapeHtml('<b>apa gitu</b>')).toBe('&lt;b&gt;apa gitu&lt;/b&gt;');
    });
  });

  describe('3. HTML Escaping (EJS <%= %> vs <%- %>)', () => {
    it('auto-escape <%= %> mengubah payload HTML/XSS menjadi teks literal, sedangkan <%- %> merender mentah', () => {
      const payloadBold = '<b>apa gitu</b>';
      const payloadImg = '<img src=x onerror=alert(1)>';

      const escapedBold = ejs.render('<%= input %>', { input: payloadBold });
      const rawBold = ejs.render('<%- input %>', { input: payloadBold });
      expect(escapedBold).toBe('&lt;b&gt;apa gitu&lt;/b&gt;');
      expect(rawBold).toBe('<b>apa gitu</b>');

      const escapedImg = ejs.render('<%= input %>', { input: payloadImg });
      const rawImg = ejs.render('<%- input %>', { input: payloadImg });
      expect(escapedImg).toBe('&lt;img src=x onerror=alert(1)&gt;');
      expect(rawImg).toBe('<img src=x onerror=alert(1)>');
    });
  });

  describe('4. SQL Injection', () => {
    it("memperlakukan payload ' OR '1'='1 sebagai string pencarian literal dan tidak membocorkan seluruh data", async () => {
      const payload = "' OR '1'='1";
      const res = await request(app)
        .get('/api/jadwal')
        .query({ dosen: payload });

      expect(res.status).toBe(200);
      expect(res.body.sukses).toBe(true);
      expect(res.body.jumlah).toBe(0);
      expect(res.body.data).toEqual([]);
    });
  });

  describe('5. XSS & Content Security Policy (CSP)', () => {
    it('menyertakan header Content-Security-Policy dan header keamanan HTTP', async () => {
      const res = await request(app).get('/api/status');
      expect(res.status).toBe(200);
      expect(res.headers['content-security-policy']).toContain("object-src 'none'");
      expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
    });

    it('membersihkan tag <script> pada payload XSS di POST /api/constraints/preferensi', async () => {
      const adminToken = createAuthToken('admin');
      vi.spyOn(db.Dosen, 'findOne').mockResolvedValueOnce({ id: 1, inisial: 'AS', nama: 'Ir. Asroni, S.T., M.Eng.' });
      vi.spyOn(db.sequelize, 'query').mockResolvedValue([[], {}]);
      vi.spyOn(db.ConstraintSoft, 'findOne').mockResolvedValueOnce({
        id: 1,
        dosen_id: 1,
        hari_off: 'Jumat',
        preferensi_waktu: 'Pagi (07:00 - 11:30)',
        alasan: "alert('XSS dari ' + document.cookie) Riset",
        update: vi.fn().mockImplementationOnce(function (vals) {
          Object.assign(this, vals);
          return Promise.resolve(this);
        }),
      });

      const res = await request(app)
        .post('/api/constraints/preferensi')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          dosenNama: 'Ir. Asroni',
          hariOff: 'Jumat',
          alasan: "<script>alert('XSS dari ' + document.cookie)</script> Riset",
        });

      expect(res.status).toBe(200);
      expect(res.body.sukses).toBe(true);
      expect(res.body.item.alasan).not.toContain('<script>');
      expect(res.body.item.alasan).toBe("alert('XSS dari ' + document.cookie) Riset");
    });
  });
});

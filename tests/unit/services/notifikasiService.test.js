const db = require('../../../models');
const notifikasiService = require('../../../services/notifikasiService');

describe('notifikasiService — Unit Tests', () => {
  it('catatPreferensi membuat 2 baris notifikasi (admin dan dosen bersangkutan)', async () => {
    const bulkSpy = vi.spyOn(db.Notifikasi, 'bulkCreate').mockResolvedValueOnce([]);

    const count = await notifikasiService.catatPreferensi({
      dosen: { id: 4, inisial: 'HQ', nama: 'Muhammad Abdul Haq, M.Kom.' },
      hariOff: 'Jumat',
      alasan: 'Riset Laboratorium',
    });

    expect(count).toBe(2);
    expect(bulkSpy).toHaveBeenCalledTimes(1);
    const rows = bulkSpy.mock.calls[0][0];
    expect(rows[0].target_role).toBe('admin');
    expect(rows[1].target_role).toBe('dosen');
    expect(rows[1].target_ref_id).toBe(4);
  });

  it('versiPublikasiBerikutnya mengembalikan v1.0 jika belum pernah dipublikasikan', async () => {
    vi.spyOn(db.Notifikasi, 'count').mockResolvedValueOnce(0);
    const versi = await notifikasiService.versiPublikasiBerikutnya(1);
    expect(versi).toBe('v1.0');
  });

  it('versiPublikasiTerakhir mengembalikan v1.2 jika sudah 3 kali publikasi', async () => {
    vi.spyOn(db.Notifikasi, 'count').mockResolvedValueOnce(3);
    const versi = await notifikasiService.versiPublikasiTerakhir(1);
    expect(versi).toBe('v1.2');
  });

  it('catatPerubahanSlot pada periode Draft hanya mengirim notifikasi ke admin', async () => {
    const bulkSpy = vi.spyOn(db.Notifikasi, 'bulkCreate').mockResolvedValueOnce([]);

    const count = await notifikasiService.catatPerubahanSlot({
      periode: { id: 1, status: 'Draft' },
      sesi: { kodeMatkul: 'TI501', mataKuliah: 'PAW', kelas: 'A', dosenList: [{ id: 1 }] },
      lama: 'Senin 08:50',
      baru: 'Selasa 08:50',
      aktor: 'rina',
    });

    expect(count).toBe(1);
    expect(bulkSpy.mock.calls[0][0]).toHaveLength(1);
    expect(bulkSpy.mock.calls[0][0][0].target_role).toBe('admin');
  });
});

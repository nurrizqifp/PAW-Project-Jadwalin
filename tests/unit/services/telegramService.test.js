const request = require('supertest');
const app = require('../../../app');
const db = require('../../../models');
const telegramConfig = require('../../../config/telegram');
const telegramService = require('../../../services/telegramService');
const { createAuthToken } = require('../../fixtures/users');

describe('telegramService — Unit & Resilience Tests', () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN;
  const originalChatId = process.env.TELEGRAM_CHAT_ID;

  afterEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = originalToken;
    process.env.TELEGRAM_CHAT_ID = originalChatId;
    telegramConfig.resetBotInstance();
    vi.restoreAllMocks();
  });

  it('isAdminChat memvalidasi TELEGRAM_CHAT_ID dengan benar', () => {
    process.env.TELEGRAM_CHAT_ID = '123456789';
    expect(telegramService.isAdminChat('123456789')).toBe(true);
    expect(telegramService.isAdminChat(123456789)).toBe(true);
    expect(telegramService.isAdminChat('987654321')).toBe(false);

    process.env.TELEGRAM_CHAT_ID = 'your_test_telegram_chat_id';
    expect(telegramService.isAdminChat('your_test_telegram_chat_id')).toBe(false);
    expect(telegramService.isAdminChat('123456789')).toBe(false);

    process.env.TELEGRAM_CHAT_ID = '';
    expect(telegramService.isAdminChat('')).toBe(false);
  });

  it('sendAdminMessage melewati pengiriman saat token atau chat ID belum dikonfigurasi', async () => {
    process.env.TELEGRAM_BOT_TOKEN = 'your_test_telegram_token';
    process.env.TELEGRAM_CHAT_ID = 'your_test_telegram_chat_id';

    const result = await telegramService.sendAdminMessage('Tes skip');
    expect(result).toEqual({ sent: false, skipped: true, reason: 'not_configured' });
  });

  it('sendAdminMessage mengirim pesan melalui bot.api.sendMessage saat terkonfigurasi', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:valid_dummy_token';
    process.env.TELEGRAM_CHAT_ID = '555666777';
    const sendMessageMock = vi.fn().mockResolvedValueOnce({ message_id: 1 });
    telegramConfig.setBotInstance({ api: { sendMessage: sendMessageMock } });

    const result = await telegramService.sendAdminMessage('Halo Admin');

    expect(result).toEqual({ sent: true });
    expect(sendMessageMock).toHaveBeenCalledTimes(1);
    expect(sendMessageMock).toHaveBeenCalledWith({
      chat_id: '555666777',
      text: 'Halo Admin',
    });
  });

  it('sendAdminMessage bersifat fail-safe ketika pengiriman ke Telegram gagal', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:valid_dummy_token';
    process.env.TELEGRAM_CHAT_ID = '555666777';
    const sendMessageMock = vi.fn().mockRejectedValueOnce(new Error('Network timeout'));
    telegramConfig.setBotInstance({ api: { sendMessage: sendMessageMock } });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const result = await telegramService.sendAdminMessage('Tes gagal');

    expect(result).toEqual({ sent: false, error: 'Network timeout' });
  });

  it('formatter notifikasi bisnis memuat informasi domain yang relevan', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:valid_dummy_token';
    process.env.TELEGRAM_CHAT_ID = '555666777';
    const sendMessageMock = vi.fn().mockResolvedValue({ message_id: 1 });
    telegramConfig.setBotInstance({ api: { sendMessage: sendMessageMock } });

    await telegramService.notifyPreferensiDosen({
      dosenNama: 'Ir. Asroni, S.T., M.Eng',
      dosenInisial: 'AS',
      hariOff: 'Jumat',
      preferensiWaktu: 'Pagi',
      alasan: 'Riset laboratorium',
      status: 'Terakomodir',
    });
    expect(sendMessageMock.mock.calls[0][0].text).toContain('PREFERENSI DOSEN BARU');
    expect(sendMessageMock.mock.calls[0][0].text).toContain('Ir. Asroni, S.T., M.Eng (AS)');
    expect(sendMessageMock.mock.calls[0][0].text).toContain('Jumat');

    await telegramService.notifyPrakrsSaved({
      nama: 'Ahmad Fauzi',
      nim: '20240140001',
      semester: 5,
      kodePeminatan: 'SE',
      jumlahMatkul: 6,
      totalSks: 18,
      zeroClash: true,
    });
    expect(sendMessageMock.mock.calls[1][0].text).toContain('RENCANA PRA-KRS DISIMPAN');
    expect(sendMessageMock.mock.calls[1][0].text).toContain('Ahmad Fauzi');
    expect(sendMessageMock.mock.calls[1][0].text).toContain('18 SKS');

    await telegramService.notifyRevisiJadwal({
      kodeMatkul: 'TI501',
      mataKuliah: 'PAW',
      kelas: 'A',
      lama: 'Senin 08:50-11:30 (F4.101)',
      baru: 'Selasa 08:50-11:30 (F4.102)',
      aktor: 'admin',
      totalKonflik: 0,
    });
    expect(sendMessageMock.mock.calls[2][0].text).toContain('REVISI SLOT JADWAL');
    expect(sendMessageMock.mock.calls[2][0].text).toContain('TI501 - PAW (Kelas A)');

    await telegramService.notifyPublikasiJadwal({
      periodeNama: 'Semester Gasal 2026/2027',
      versi: 'v1.1',
      jumlahSesi: 104,
      totalKonflik: 0,
    });
    expect(sendMessageMock.mock.calls[3][0].text).toContain('JADWAL KULIAH TERPUBLIKASI');
    expect(sendMessageMock.mock.calls[3][0].text).toContain('v1.1');
    expect(sendMessageMock.mock.calls[3][0].text).toContain('104 sesi');
  });

  it('POST /api/jadwal/prakrs/simpan tetap berhasil (HTTP 200) meski notifikasi Telegram gagal', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:valid_dummy_token';
    process.env.TELEGRAM_CHAT_ID = '555666777';
    const sendMessageMock = vi.fn().mockRejectedValueOnce(new Error('Telegram API 500'));
    telegramConfig.setBotInstance({ api: { sendMessage: sendMessageMock } });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.spyOn(db.PeriodeJadwal, 'findAll').mockResolvedValue([
      {
        id: 1,
        nama: 'Semester Gasal 2026/2027',
        semester_tipe: 'Ganjil',
        tahun_akademik: '2026/2027',
        status: 'Terpublikasi',
        published_at: new Date('2099-12-31T12:00:00Z'),
      },
    ]);
    vi.spyOn(db.Mahasiswa, 'update').mockResolvedValue([1]);
    vi.spyOn(db.MahasiswaPrakrs, 'findOne').mockResolvedValue(null);
    vi.spyOn(db.MahasiswaPrakrs, 'create').mockResolvedValue({});

    const mhsToken = createAuthToken('mahasiswa');
    const res = await request(app)
      .post('/api/jadwal/prakrs/simpan')
      .set('Authorization', `Bearer ${mhsToken}`)
      .send({
        semester: 5,
        kodePeminatan: 'SE',
        selectedSesis: [
          {
            kodeMatkul: 'TI501',
            mataKuliah: 'Pengembangan Aplikasi Web',
            kelas: 'A',
            sks: 3,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(sendMessageMock).toHaveBeenCalledTimes(1);
  });
});

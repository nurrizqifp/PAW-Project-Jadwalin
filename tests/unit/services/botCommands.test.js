const jadwalSummaryService = require('../../../services/jadwalSummaryService');
const { registerHandlers } = require('../../../bot/bot');
const { handleStart } = require('../../../bot/handlers/start.handler');
const { handleStatus } = require('../../../bot/handlers/status.handler');
const { handlePreferensi } = require('../../../bot/handlers/preferensi.handler');
const { handleKonflik } = require('../../../bot/handlers/konflik.handler');

function createMockCtx(chatId) {
  return {
    chatId,
    chat: { id: chatId },
    reply: vi.fn().mockResolvedValue({}),
  };
}

describe('jadwalSummaryService & Admin Bot Commands — Unit Tests', () => {
  const originalChatId = process.env.TELEGRAM_CHAT_ID;

  beforeEach(() => {
    process.env.TELEGRAM_CHAT_ID = '999000111';
  });

  afterEach(() => {
    process.env.TELEGRAM_CHAT_ID = originalChatId;
    vi.restoreAllMocks();
  });

  it('formatters menghasilkan teks status, preferensi, dan konflik yang sesuai', () => {
    const statusText = jadwalSummaryService.formatStatusText({
      dataSource: 'postgresql',
      periode: { nama: 'Semester Gasal 2026/2027' },
      statusJadwal: 'Terpublikasi',
      totalSesi: 104,
      totalKonflik: 0,
      prakrsAccess: { isOpen: true, deadline: '2027-01-31' },
      master: { totalDosen: 21, totalMatkul: 77, totalRuangan: 12, totalMahasiswa: 7 },
    });
    expect(statusText).toContain('STATUS SISTEM JADWALIN');
    expect(statusText).toContain('104 sesi');
    expect(statusText).toContain('0 Bentrok');
    expect(statusText).toContain('PostgreSQL');
    expect(statusText).toContain('Dibuka s/d 2027-01-31');

    expect(jadwalSummaryService.formatPreferensiText([])).toContain('Belum ada data preferensi');
    const prefText = jadwalSummaryService.formatPreferensiText([
      {
        dosenNama: 'Ir. Asroni, S.T., M.Eng',
        hariOff: 'Jumat',
        preferensiWaktu: 'Pagi',
        alasan: 'Riset laboratorium',
        status: 'Terakomodir',
      },
    ]);
    expect(prefText).toContain('PREFERENSI DOSEN (1 data)');
    expect(prefText).toContain('Ir. Asroni, S.T., M.Eng');
    expect(prefText).toContain('Jumat');

    const zeroKonflik = jadwalSummaryService.formatKonflikText({
      periodeNama: 'Semester Gasal 2026/2027',
      totalSesi: 104,
      totalKonflik: 0,
      daftarKonflik: [],
    });
    expect(zeroKonflik).toContain('Bebas Bentrok');

    const withKonflik = jadwalSummaryService.formatKonflikText({
      periodeNama: 'Semester Gasal 2026/2027',
      totalSesi: 104,
      totalKonflik: 2,
      daftarKonflik: [
        { kode: 'HC-01', jenis: 'Bentrok Dosen', deskripsi: 'Dosen AS bentrok di Senin.' },
        { kode: 'HC-03', jenis: 'Pelanggaran Jeda Dhuhur', deskripsi: 'TI501 melewati 11:30-12:10.' },
      ],
    });
    expect(withKonflik).toContain('LAPORAN KONFLIK JADWAL');
    expect(withKonflik).toContain('HC-01: 1');
    expect(withKonflik).toContain('HC-03: 1');
    expect(withKonflik).toContain('Dosen AS bentrok di Senin.');
  });

  it('registerHandlers mendaftarkan command start, status, preferensi, dan konflik', () => {
    const mockBot = {
      command: vi.fn(),
      catch: vi.fn(),
    };

    registerHandlers(mockBot);

    const registeredCommands = mockBot.command.mock.calls.map((call) => call[0]);
    expect(registeredCommands).toEqual(['start', 'status', 'preferensi', 'konflik']);
    expect(mockBot.catch).toHaveBeenCalledTimes(1);
  });

  it('/start menampilkan menu admin untuk admin dan pesan sopan untuk non-admin', async () => {
    const adminCtx = createMockCtx('999000111');
    await handleStart(adminCtx);
    expect(adminCtx.reply).toHaveBeenCalledTimes(1);
    const adminMsg = adminCtx.reply.mock.calls[0][0];
    expect(adminMsg).toContain('/status');
    expect(adminMsg).toContain('/preferensi');
    expect(adminMsg).toContain('/konflik');

    const guestCtx = createMockCtx('111222333');
    await handleStart(guestCtx);
    expect(guestCtx.reply).toHaveBeenCalledTimes(1);
    const guestMsg = guestCtx.reply.mock.calls[0][0];
    expect(guestMsg).toContain('khusus untuk Admin Akademik');
    expect(guestMsg).not.toContain('/status');
  });

  it('/status, /preferensi, dan /konflik menolak non-admin tanpa memanggil service backend', async () => {
    const statusSpy = vi.spyOn(jadwalSummaryService, 'getSystemSummary');
    const prefSpy = vi.spyOn(jadwalSummaryService, 'getPreferensiDosenList');
    const konflikSpy = vi.spyOn(jadwalSummaryService, 'getKonflikSummary');

    const ctx1 = createMockCtx('111222333');
    const ctx2 = createMockCtx('111222333');
    const ctx3 = createMockCtx('111222333');

    await handleStatus(ctx1);
    await handlePreferensi(ctx2);
    await handleKonflik(ctx3);

    expect(ctx1.reply.mock.calls[0][0]).toContain('Akses ditolak');
    expect(ctx2.reply.mock.calls[0][0]).toContain('Akses ditolak');
    expect(ctx3.reply.mock.calls[0][0]).toContain('Akses ditolak');
    expect(statusSpy).not.toHaveBeenCalled();
    expect(prefSpy).not.toHaveBeenCalled();
    expect(konflikSpy).not.toHaveBeenCalled();
  });

  it('/status, /preferensi, dan /konflik mengembalikan data backend untuk admin', async () => {
    vi.spyOn(jadwalSummaryService, 'getSystemSummary').mockResolvedValueOnce({
      dataSource: 'postgresql',
      periode: { nama: 'Semester Gasal 2026/2027' },
      statusJadwal: 'Terpublikasi',
      totalSesi: 104,
      totalKonflik: 0,
      prakrsAccess: { isOpen: true, deadline: '2027-01-31' },
      master: { totalDosen: 21, totalMatkul: 77, totalRuangan: 12, totalMahasiswa: 7 },
    });
    vi.spyOn(jadwalSummaryService, 'getPreferensiDosenList').mockResolvedValueOnce([
      {
        dosenNama: 'Dr. Dwijoko',
        hariOff: 'Selasa',
        preferensiWaktu: 'Siang',
        alasan: 'Rapat Prodi',
        status: 'Terakomodir',
      },
    ]);
    vi.spyOn(jadwalSummaryService, 'getKonflikSummary').mockResolvedValueOnce({
      periodeNama: 'Semester Gasal 2026/2027',
      totalSesi: 104,
      totalKonflik: 0,
      daftarKonflik: [],
    });

    const statusCtx = createMockCtx('999000111');
    const prefCtx = createMockCtx('999000111');
    const konflikCtx = createMockCtx('999000111');

    await handleStatus(statusCtx);
    await handlePreferensi(prefCtx);
    await handleKonflik(konflikCtx);

    expect(statusCtx.reply.mock.calls[0][0]).toContain('104 sesi');
    expect(prefCtx.reply.mock.calls[0][0]).toContain('Dr. Dwijoko');
    expect(konflikCtx.reply.mock.calls[0][0]).toContain('Bebas Bentrok');
  });

  it('/status membalas pesan error ramah tanpa throw jika service backend gagal', async () => {
    vi.spyOn(jadwalSummaryService, 'getSystemSummary').mockRejectedValueOnce(
      new Error('DB connection lost')
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const ctx = createMockCtx('999000111');
    await handleStatus(ctx);

    expect(ctx.reply).toHaveBeenCalledWith('Gagal mengambil status sistem. Silakan coba lagi.');
  });
});

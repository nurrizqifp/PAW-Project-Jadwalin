const {
  DEFAULT_SLOT_WAKTU,
  buildSolverPayload,
  buildPrompt,
  validateGeneratedSchedule,
  solveDeterministicFallback,
  generateSchedule,
} = require('../../../services/aiSolverService');
const { sampleDosen, sampleRuangan, sampleMatkul, validJadwalSample } = require('../../fixtures/jadwal');

describe('aiSolverService — Unit Tests', () => {
  const payload = buildSolverPayload({
    dosen: sampleDosen,
    ruangan: sampleRuangan,
    mataKuliah: sampleMatkul,
  });

  it('buildSolverPayload menyusun master data dan slot default dengan benar', () => {
    expect(payload.dosen).toHaveLength(sampleDosen.length);
    expect(payload.ruangan).toHaveLength(sampleRuangan.length);
    expect(payload.mataKuliah).toHaveLength(sampleMatkul.length);
    expect(payload.slotWaktuTersedia).toEqual(DEFAULT_SLOT_WAKTU);
  });

  it('buildPrompt menyertakan aturan Hard & Soft Constraints dalam instruksi', () => {
    const prompt = buildPrompt(payload);
    expect(prompt).toContain('HC-01');
    expect(prompt).toContain('HC-02');
    expect(prompt).toContain('HC-03');
    expect(prompt).toContain('Lab Matching');
    expect(prompt).toContain('SC-01');
    expect(prompt).toContain('TI501');
  });

  it('validateGeneratedSchedule mengembalikan 0 konflik untuk jadwal valid', () => {
    const result = validateGeneratedSchedule(validJadwalSample, payload, 0.5);
    expect(result.konflik).toHaveLength(0);
    expect(result.evaluasi.pelanggaranHardConstraint).toBe(0);
    expect(result.evaluasi.persenLabMatching).toBe(100);
    expect(result.evaluasi.totalSesi).toBe(2);
  });

  it('validateGeneratedSchedule mendeteksi HC-01 bentrok dosen & team teaching', () => {
    const bentrokDosen = [
      { ...validJadwalSample[0], hari: 'Senin', jamMulai: '08:50', jamSelesai: '11:30', dosenInisial: 'DP;QA', ruang: 'F6.003' },
      { ...validJadwalSample[1], hari: 'Senin', jamMulai: '09:00', jamSelesai: '11:00', dosenInisial: 'QA', ruang: 'LAB-MM' },
    ];
    const result = validateGeneratedSchedule(bentrokDosen, payload);
    expect(result.konflik.some((k) => k.kode === 'HC-01')).toBe(true);
  });

  it('validateGeneratedSchedule mendeteksi HC-02 bentrok ruangan', () => {
    const bentrokRuang = [
      { ...validJadwalSample[0], hari: 'Senin', jamMulai: '08:50', jamSelesai: '11:30', dosenInisial: 'AS', ruang: 'F6.003' },
      { ...validJadwalSample[0], id: 9, kodeMatkul: 'TI503', hari: 'Senin', jamMulai: '09:30', jamSelesai: '11:00', dosenInisial: 'HQ', ruang: 'F6.003' },
    ];
    const result = validateGeneratedSchedule(bentrokRuang, payload);
    expect(result.konflik.some((k) => k.kode === 'HC-02')).toBe(true);
  });

  it('validateGeneratedSchedule mendeteksi HC-03 pelanggaran jeda Dhuhur dan Ashar', () => {
    const langgarDhuhur = [
      { ...validJadwalSample[0], jamMulai: '11:00', jamSelesai: '12:30' },
    ];
    const langgarAshar = [
      { ...validJadwalSample[0], jamMulai: '14:30', jamSelesai: '16:00' },
    ];
    expect(validateGeneratedSchedule(langgarDhuhur, payload).konflik.some((k) => k.kode === 'HC-03')).toBe(true);
    expect(validateGeneratedSchedule(langgarAshar, payload).konflik.some((k) => k.kode === 'HC-03')).toBe(true);
  });

  it('validateGeneratedSchedule mendeteksi HC-LAB bila Praktikum ditempatkan di ruang teori', () => {
    const salahRuang = [
      { ...validJadwalSample[1], ruang: 'F6.003', jenis: 'Praktikum' },
    ];
    const result = validateGeneratedSchedule(salahRuang, payload);
    expect(result.konflik.some((k) => k.kode === 'HC-LAB')).toBe(true);
    expect(result.evaluasi.persenLabMatching).toBe(0);
  });

  it('solveDeterministicFallback menghasilkan jadwal bebas bentrok secara lokal', () => {
    const jadwal = solveDeterministicFallback(payload);
    expect(jadwal).toHaveLength(sampleMatkul.length);
    const validation = validateGeneratedSchedule(jadwal, payload);
    expect(validation.konflik).toHaveLength(0);
  });

  it('generateSchedule beralih ke local-fallback bila API key tidak tersedia', async () => {
    const res = await generateSchedule({
      payload: {
        dosen: sampleDosen,
        ruangan: sampleRuangan,
        mataKuliah: sampleMatkul,
      },
      apiKey: '',
    });
    expect(res.sukses).toBe(true);
    expect(res.source).toBe('local-fallback');
    expect(res.jadwal).toHaveLength(sampleMatkul.length);
    expect(res.konflik).toHaveLength(0);
  });

  it('generateSchedule menggunakan output Gemini API ketika fetch berhasil', async () => {
    const mockFetch = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({ jadwal: validJadwalSample }),
                },
              ],
            },
          },
        ],
      }),
    });

    const res = await generateSchedule({
      payload: {
        dosen: sampleDosen,
        ruangan: sampleRuangan,
        mataKuliah: sampleMatkul,
      },
      apiKey: 'fake-api-key-for-test',
      model: 'gemini-flash-lite-latest',
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(res.sukses).toBe(true);
    expect(res.source).toBe('gemini-api');
    expect(res.jadwal).toHaveLength(2);
  });
});

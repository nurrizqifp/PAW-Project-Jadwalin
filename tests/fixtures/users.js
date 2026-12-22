const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'jadwalin_test_secret_key_2026';

const sampleUsers = {
  admin: {
    id: 1,
    username: 'rina',
    nama: 'Rina Wulandari, S.T.',
    role: 'admin',
    refId: null,
  },
  dosen: {
    id: 2,
    username: '198501012010011001',
    nama: 'Ir. Asroni, S.T., M.Eng.',
    role: 'dosen',
    refId: 1,
  },
  mahasiswa: {
    id: 3,
    username: '20240140056',
    nama: 'Nur Rizqi Febriansyah Putra',
    role: 'mahasiswa',
    refId: 10,
  },
};

function createAuthToken(role = 'admin', overrides = {}) {
  const base = sampleUsers[role] || sampleUsers.admin;
  return jwt.sign({ ...base, ...overrides }, JWT_SECRET, { expiresIn: '1h' });
}

module.exports = {
  JWT_SECRET,
  sampleUsers,
  createAuthToken,
};

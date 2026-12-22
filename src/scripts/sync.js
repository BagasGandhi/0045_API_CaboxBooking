// Membuat tabel yang belum ada. Pakai: npm run db:sync
// Tambahkan --reset untuk menghapus semua tabel lalu membuat ulang (HANYA untuk pengembangan): npm run db:reset
require('dotenv').config();
const { db } = require('../models');

(async () => {
  const reset = process.argv.includes('--reset');
  try {
    await db.sequelize.sync({ force: reset });
    console.log(reset ? 'Semua tabel dibuat ulang (data lama dihapus)' : 'Tabel siap dipakai');
  } catch (error) {
    console.error('Gagal membuat tabel:', error.message);
    process.exitCode = 1;
  } finally {
    await db.sequelize.close();
  }
})();

// Membuat akun Admin pertama (Admin tidak bisa mendaftar sendiri). Pakai: npm run db:seed
// Aman dijalankan berulang: jika email Admin sudah ada, tidak dibuat lagi.
require('dotenv').config();
const bcrypt = require('bcrypt');
const { db } = require('../models');
const { ROLE } = require('../constants/status');

(async () => {
  const nama = process.env.ADMIN_NAMA;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  try {
    if (!nama || !email || !password) {
      throw new Error('ADMIN_NAMA, ADMIN_EMAIL, dan ADMIN_PASSWORD wajib diisi di .env');
    }
    if (password.length < 6) {
      throw new Error('ADMIN_PASSWORD minimal 6 karakter');
    }

    const sudahAda = await db.User.findOne({ where: { email } });
    if (sudahAda) {
      console.log(`Akun ${email} sudah ada, dilewati`);
    } else {
      await db.User.create({
        nama,
        email,
        password: await bcrypt.hash(password, 10),
        role: ROLE.ADMIN
      });
      console.log(`Akun Admin ${email} berhasil dibuat`);
    }
  } catch (error) {
    console.error('Seeding gagal:', error.message);
    process.exitCode = 1;
  } finally {
    await db.sequelize.close();
  }
})();

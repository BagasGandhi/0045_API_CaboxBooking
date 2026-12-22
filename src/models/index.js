const sequelize = require('../config/database');

const db = { sequelize };

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('Koneksi database berhasil');
  } catch (error) {
    console.error('Koneksi database gagal:', error.message);
  }
};

module.exports = { db, connectDB };

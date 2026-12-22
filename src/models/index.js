const sequelize = require('../config/database');
const User = require('./User.model');
const Paket = require('./Paket.model');
const Jadwal = require('./Jadwal.model');
const Booking = require('./Booking.model');
const Pembayaran = require('./Pembayaran.model');

// Relasi sesuai SRS 6.1 dan Appendix B.1.
// bookings (user_id, paket_id, jadwal_id): ON DELETE RESTRICT.
const restrict = { onDelete: 'RESTRICT', onUpdate: 'CASCADE' };

User.hasMany(Booking, { foreignKey: { name: 'user_id', allowNull: false }, ...restrict });
Booking.belongsTo(User, { foreignKey: { name: 'user_id', allowNull: false }, ...restrict });

Paket.hasMany(Booking, { foreignKey: { name: 'paket_id', allowNull: false }, ...restrict });
Booking.belongsTo(Paket, { foreignKey: { name: 'paket_id', allowNull: false }, ...restrict });

Jadwal.hasMany(Booking, { foreignKey: { name: 'jadwal_id', allowNull: false }, ...restrict });
Booking.belongsTo(Jadwal, { foreignKey: { name: 'jadwal_id', allowNull: false }, ...restrict });

// pembayarans.booking_id: ON DELETE CASCADE.
const cascade = { onDelete: 'CASCADE', onUpdate: 'CASCADE' };

Booking.hasMany(Pembayaran, { foreignKey: { name: 'booking_id', allowNull: false }, ...cascade });
Pembayaran.belongsTo(Booking, { foreignKey: { name: 'booking_id', allowNull: false }, ...cascade });

const db = { sequelize, User, Paket, Jadwal, Booking, Pembayaran };

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('Koneksi database berhasil');
  } catch (error) {
    console.error('Koneksi database gagal:', error.message);
  }
};

module.exports = { db, connectDB };

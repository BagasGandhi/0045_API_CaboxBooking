const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { STATUS_BOOKING } = require('../constants/status');

const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  kode_booking: { type: DataTypes.STRING(20), allowNull: false, unique: true }, // BK + tanggal + nomor urut
  status: {
    type: DataTypes.ENUM(
      STATUS_BOOKING.MENUNGGU_PEMBAYARAN,
      STATUS_BOOKING.TERKONFIRMASI,
      STATUS_BOOKING.SELESAI,
      STATUS_BOOKING.DIBATALKAN
    ),
    allowNull: false,
    defaultValue: STATUS_BOOKING.MENUNGGU_PEMBAYARAN
  },
  catatan: { type: DataTypes.STRING(255), allowNull: true }
  // user_id, paket_id, jadwal_id (FK) dibuat lewat relasi di models/index.js
}, {
  tableName: 'bookings'
});

module.exports = Booking;

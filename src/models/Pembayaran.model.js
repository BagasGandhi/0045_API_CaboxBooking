const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { STATUS_PEMBAYARAN } = require('../constants/status');

const Pembayaran = sequelize.define('Pembayaran', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  metode: { type: DataTypes.STRING(50), allowNull: false }, // Transfer Bank, E-Wallet, QRIS
  jumlah: { type: DataTypes.INTEGER, allowNull: false },
  status: {
    type: DataTypes.ENUM(
      STATUS_PEMBAYARAN.MENUNGGU_VERIFIKASI,
      STATUS_PEMBAYARAN.LUNAS,
      STATUS_PEMBAYARAN.DITOLAK
    ),
    allowNull: false,
    defaultValue: STATUS_PEMBAYARAN.MENUNGGU_VERIFIKASI
  },
  bukti_bayar: { type: DataTypes.STRING(255), allowNull: false }, // path file bukti di server
  catatan_admin: { type: DataTypes.STRING(255), allowNull: true } // alasan penolakan
  // booking_id (FK) dibuat lewat relasi di models/index.js
}, {
  tableName: 'pembayarans'
});

module.exports = Pembayaran;

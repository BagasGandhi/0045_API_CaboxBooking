const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { STATUS_SLOT } = require('../constants/status');

const Jadwal = sequelize.define('Jadwal', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  tanggal: { type: DataTypes.DATEONLY, allowNull: false },
  jam_mulai: { type: DataTypes.TIME, allowNull: false },
  jam_selesai: { type: DataTypes.TIME, allowNull: false },
  lokasi: { type: DataTypes.STRING(100), allowNull: false },
  status: {
    type: DataTypes.ENUM(STATUS_SLOT.TERSEDIA, STATUS_SLOT.TERPESAN),
    allowNull: false,
    defaultValue: STATUS_SLOT.TERSEDIA
  }
}, {
  tableName: 'jadwals',
  timestamps: false // kamus data SRS tidak memuat created_at untuk jadwals
});

module.exports = Jadwal;

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Paket = sequelize.define('Paket', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nama: { type: DataTypes.STRING(100), allowNull: false },
  durasi_menit: { type: DataTypes.INTEGER, allowNull: false },
  harga: { type: DataTypes.INTEGER, allowNull: false },
  deskripsi: { type: DataTypes.TEXT, allowNull: true },
  foto: { type: DataTypes.STRING(255), allowNull: true } // path foto di server
}, {
  tableName: 'pakets',
  timestamps: false // kamus data SRS tidak memuat created_at untuk pakets
});

module.exports = Paket;

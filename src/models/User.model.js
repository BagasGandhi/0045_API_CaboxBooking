const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { ROLE } = require('../constants/status');

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nama: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: false }, // hash bcrypt
  role: { type: DataTypes.ENUM(ROLE.ADMIN, ROLE.CUSTOMER), allowNull: false },
  refresh_token: { type: DataTypes.STRING(64), allowNull: true } // hash Refresh Token aktif
}, {
  tableName: 'users'
});

module.exports = User;

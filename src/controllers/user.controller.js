const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { db } = require('../models');
const { ROLE } = require('../constants/status');
const { isBlank, isValidEmail } = require('../utils/validator');
const { toUserResponse } = require('../utils/userResponse');

const VALID_ROLES = [ROLE.ADMIN, ROLE.CUSTOMER];

// GET /api/users?search=... (REQ-13, REQ-14)
const getAllUsers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const where = {};

    if (!isBlank(search)) {
      const keyword = `%${search.trim()}%`;
      where[Op.or] = [
        { nama: { [Op.like]: keyword } },
        { email: { [Op.like]: keyword } }
      ];
    }

    const users = await db.User.findAll({
      where,
      order: [['created_at', 'DESC']]
    });

    res.json({
      message: 'Berhasil mengambil daftar pengguna',
      data: users.map(toUserResponse)
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });

    res.json({ message: 'Berhasil mengambil detail pengguna', data: toUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

// POST /api/users (REQ-15)
const createUser = async (req, res, next) => {
  try {
    const { nama, email, password, role } = req.body;

    if (isBlank(nama)) return res.status(400).json({ message: 'Nama wajib diisi' });
    if (!isValidEmail(email)) return res.status(400).json({ message: 'Format email tidak valid' });
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Kata sandi minimal 6 karakter' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Role harus Admin atau Customer' });
    }

    const emailBersih = email.trim().toLowerCase();
    const sudahAda = await db.User.findOne({ where: { email: emailBersih } });
    if (sudahAda) return res.status(409).json({ message: 'Email sudah terdaftar' });

    const user = await db.User.create({
      nama: nama.trim(),
      email: emailBersih,
      password: await bcrypt.hash(password, 10),
      role
    });

    res.status(201).json({ message: 'Pengguna berhasil ditambahkan', data: toUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/:id (REQ-16)
const updateUser = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });

    const { nama, email, role } = req.body;

    if (isBlank(nama)) return res.status(400).json({ message: 'Nama wajib diisi' });
    if (!isValidEmail(email)) return res.status(400).json({ message: 'Format email tidak valid' });
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: 'Role harus Admin atau Customer' });
    }

    const emailBersih = email.trim().toLowerCase();
    if (emailBersih !== user.email) {
      const sudahAda = await db.User.findOne({ where: { email: emailBersih } });
      if (sudahAda) return res.status(409).json({ message: 'Email sudah digunakan pengguna lain' });
    }

    await user.update({
      nama: nama.trim(),
      email: emailBersih,
      role
    });

    res.json({ message: 'Pengguna berhasil diperbarui', data: toUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/users/:id (REQ-17, REQ-18)
const deleteUser = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });

    // REQ-18: tolak hapus akun sendiri yang sedang login
    if (user.id === req.user.id) {
      return res.status(409).json({ message: 'Tidak dapat menghapus akun yang sedang digunakan login' });
    }

    // REQ-18: tolak hapus akun yang masih direferensikan data Booking
    const jumlahBooking = await db.Booking.count({ where: { user_id: user.id } });
    if (jumlahBooking > 0) {
      return res.status(409).json({ message: 'Pengguna tidak dapat dihapus karena masih memiliki data Booking' });
    }

    await user.destroy();
    res.json({ message: 'Pengguna berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, deleteUser };

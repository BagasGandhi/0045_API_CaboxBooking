const { db } = require('../models');
const { isBlank } = require('../utils/validator');
const { toUserResponse } = require('../utils/userResponse');

// GET /api/profile (REQ-19)
const getProfile = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });

    res.json({ message: 'Berhasil mengambil profil', data: toUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

// PUT /api/profile (REQ-19) - mengubah nama profil sendiri
const updateProfile = async (req, res, next) => {
  try {
    const { nama } = req.body;
    if (isBlank(nama)) return res.status(400).json({ message: 'Nama wajib diisi' });

    const user = await db.User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });

    await user.update({ nama: nama.trim() });
    res.json({ message: 'Profil berhasil diperbarui', data: toUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile };

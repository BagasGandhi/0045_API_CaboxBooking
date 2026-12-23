const { Op } = require('sequelize');
const { db } = require('../models');
const { isBlank, isPositiveInt } = require('../utils/validator');
const { removeFileSafe } = require('../middlewares/upload.middleware');

const validatePaketInput = ({ nama, durasi_menit, harga }) => {
  if (isBlank(nama)) return 'Nama paket wajib diisi';
  if (!isPositiveInt(durasi_menit)) return 'Durasi harus berupa bilangan bulat lebih dari 0';
  if (!isPositiveInt(harga)) return 'Harga harus berupa bilangan bulat lebih dari 0';
  return null;
};

// GET /api/pakets?search=... (REQ-23, REQ-25)
const getAllPakets = async (req, res, next) => {
  try {
    const { search } = req.query;
    const where = {};

    if (!isBlank(search)) {
      where.nama = { [Op.like]: `%${search.trim()}%` };
    }

    const pakets = await db.Paket.findAll({
      where,
      order: [['id', 'DESC']]
    });

    res.json({ message: 'Berhasil mengambil daftar paket', data: pakets });
  } catch (error) {
    next(error);
  }
};

// GET /api/pakets/:id (REQ-24)
const getPaketById = async (req, res, next) => {
  try {
    const paket = await db.Paket.findByPk(req.params.id);
    if (!paket) return res.status(404).json({ message: 'Paket tidak ditemukan' });

    res.json({ message: 'Berhasil mengambil detail paket', data: paket });
  } catch (error) {
    next(error);
  }
};

// POST /api/pakets (REQ-20, REQ-21, REQ-22)
const createPaket = async (req, res, next) => {
  const uploadedPath = req.file ? `uploads/pakets/${req.file.filename}` : null;
  try {
    const { nama, durasi_menit, harga, deskripsi } = req.body;
    const errorMsg = validatePaketInput({ nama, durasi_menit, harga });
    if (errorMsg) {
      removeFileSafe(uploadedPath);
      return res.status(400).json({ message: errorMsg });
    }

    const paket = await db.Paket.create({
      nama: nama.trim(),
      durasi_menit: Number(durasi_menit),
      harga: Number(harga),
      deskripsi: isBlank(deskripsi) ? null : deskripsi.trim(),
      foto: uploadedPath
    });

    res.status(201).json({ message: 'Paket berhasil ditambahkan', data: paket });
  } catch (error) {
    removeFileSafe(uploadedPath);
    next(error);
  }
};

// PUT /api/pakets/:id (REQ-26)
const updatePaket = async (req, res, next) => {
  const uploadedPath = req.file ? `uploads/pakets/${req.file.filename}` : null;
  try {
    const paket = await db.Paket.findByPk(req.params.id);
    if (!paket) {
      removeFileSafe(uploadedPath);
      return res.status(404).json({ message: 'Paket tidak ditemukan' });
    }

    const { nama, durasi_menit, harga, deskripsi } = req.body;
    const errorMsg = validatePaketInput({ nama, durasi_menit, harga });
    if (errorMsg) {
      removeFileSafe(uploadedPath);
      return res.status(400).json({ message: errorMsg });
    }

    const oldFoto = paket.foto;
    const newFoto = uploadedPath || oldFoto;

    await paket.update({
      nama: nama.trim(),
      durasi_menit: Number(durasi_menit),
      harga: Number(harga),
      deskripsi: isBlank(deskripsi) ? null : deskripsi.trim(),
      foto: newFoto
    });

    if (uploadedPath && oldFoto) removeFileSafe(oldFoto);

    res.json({ message: 'Paket berhasil diperbarui', data: paket });
  } catch (error) {
    removeFileSafe(uploadedPath);
    next(error);
  }
};

// DELETE /api/pakets/:id (REQ-27, REQ-28)
const deletePaket = async (req, res, next) => {
  try {
    const paket = await db.Paket.findByPk(req.params.id);
    if (!paket) return res.status(404).json({ message: 'Paket tidak ditemukan' });

    const jumlahBooking = await db.Booking.count({ where: { paket_id: paket.id } });
    if (jumlahBooking > 0) {
      return res.status(409).json({
        message: 'Paket tidak dapat dihapus karena masih direferensikan oleh data Booking'
      });
    }

    const oldFoto = paket.foto;
    await paket.destroy();
    removeFileSafe(oldFoto);

    res.json({ message: 'Paket berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllPakets, getPaketById, createPaket, updatePaket, deletePaket };

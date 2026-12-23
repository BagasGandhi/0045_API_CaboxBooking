const { Op } = require('sequelize');
const { db } = require('../models');
const { ROLE, STATUS_SLOT } = require('../constants/status');
const { isBlank } = require('../utils/validator');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

// Normalisasi HH:mm -> HH:mm:00 agar perbandingan waktu konsisten dengan tipe TIME MySQL
const normalizeTime = (t) => (t.length === 5 ? `${t}:00` : t);

// Tanggal hari ini dalam WIB (UTC+7) format YYYY-MM-DD (SRS 6.3)
const getTodayWIB = () => {
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return nowWib.toISOString().slice(0, 10);
};

const validateJadwalInput = ({ tanggal, jam_mulai, jam_selesai, lokasi }) => {
  if (isBlank(tanggal) || !DATE_REGEX.test(String(tanggal).trim())) {
    return 'Format tanggal harus YYYY-MM-DD';
  }
  if (isBlank(jam_mulai) || !TIME_REGEX.test(String(jam_mulai).trim())) {
    return 'Format jam mulai harus HH:mm atau HH:mm:ss';
  }
  if (isBlank(jam_selesai) || !TIME_REGEX.test(String(jam_selesai).trim())) {
    return 'Format jam selesai harus HH:mm atau HH:mm:ss';
  }
  if (normalizeTime(jam_selesai.trim()) <= normalizeTime(jam_mulai.trim())) {
    return 'Jam selesai harus setelah jam mulai';
  }
  if (isBlank(lokasi)) {
    return 'Lokasi/booth wajib diisi';
  }
  return null;
};

// Cek tumpang tindih pada tanggal dan lokasi yang sama (REQ-30)
const hasOverlap = async ({ tanggal, jam_mulai, jam_selesai, lokasi, excludeId = null }) => {
  const where = {
    tanggal,
    lokasi,
    jam_mulai: { [Op.lt]: jam_selesai },
    jam_selesai: { [Op.gt]: jam_mulai }
  };
  if (excludeId) where.id = { [Op.ne]: excludeId };

  const bentrok = await db.Jadwal.findOne({ where });
  return Boolean(bentrok);
};

// GET /api/jadwals?tanggal=...&lokasi=... (REQ-34, REQ-35, REQ-36)
const getAllJadwals = async (req, res, next) => {
  try {
    const { tanggal, lokasi } = req.query;
    const where = {};

    if (!isBlank(lokasi)) {
      where.lokasi = { [Op.like]: `%${lokasi.trim()}%` };
    }

    if (req.user.role === ROLE.CUSTOMER) {
      // REQ-35: Customer hanya melihat slot Tersedia, dimulai dari hari ini (WIB)
      const today = getTodayWIB();
      where.status = STATUS_SLOT.TERSEDIA;

      if (!isBlank(tanggal)) {
        const tgl = tanggal.trim();
        if (tgl < today) {
          return res.json({ message: 'Berhasil mengambil daftar jadwal', data: [] });
        }
        where.tanggal = tgl;
      } else {
        where.tanggal = { [Op.gte]: today };
      }
    } else if (!isBlank(tanggal)) {
      // REQ-34: Admin melihat semua status
      where.tanggal = tanggal.trim();
    }

    const jadwals = await db.Jadwal.findAll({
      where,
      order: [
        ['tanggal', 'ASC'],
        ['jam_mulai', 'ASC']
      ]
    });

    res.json({ message: 'Berhasil mengambil daftar jadwal', data: jadwals });
  } catch (error) {
    next(error);
  }
};

// GET /api/jadwals/:id
const getJadwalById = async (req, res, next) => {
  try {
    const jadwal = await db.Jadwal.findByPk(req.params.id);
    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });

    res.json({ message: 'Berhasil mengambil detail jadwal', data: jadwal });
  } catch (error) {
    next(error);
  }
};

// POST /api/jadwals (REQ-29, REQ-30)
const createJadwal = async (req, res, next) => {
  try {
    const { tanggal, jam_mulai, jam_selesai, lokasi } = req.body;
    const errorMsg = validateJadwalInput({ tanggal, jam_mulai, jam_selesai, lokasi });
    if (errorMsg) return res.status(400).json({ message: errorMsg });

    const data = {
      tanggal: tanggal.trim(),
      jam_mulai: normalizeTime(jam_mulai.trim()),
      jam_selesai: normalizeTime(jam_selesai.trim()),
      lokasi: lokasi.trim(),
      status: STATUS_SLOT.TERSEDIA
    };

    if (await hasOverlap(data)) {
      return res.status(409).json({
        message: 'Rentang waktu tumpang tindih dengan slot lain pada tanggal dan lokasi yang sama'
      });
    }

    const jadwal = await db.Jadwal.create(data);
    res.status(201).json({ message: 'Jadwal berhasil ditambahkan', data: jadwal });
  } catch (error) {
    next(error);
  }
};

// PUT /api/jadwals/:id (REQ-31, REQ-33)
const updateJadwal = async (req, res, next) => {
  try {
    const jadwal = await db.Jadwal.findByPk(req.params.id);
    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });

    if (jadwal.status === STATUS_SLOT.TERPESAN) {
      return res.status(409).json({ message: 'Slot yang berstatus Terpesan tidak dapat diubah' });
    }

    const { tanggal, jam_mulai, jam_selesai, lokasi } = req.body;
    const errorMsg = validateJadwalInput({ tanggal, jam_mulai, jam_selesai, lokasi });
    if (errorMsg) return res.status(400).json({ message: errorMsg });

    const data = {
      tanggal: tanggal.trim(),
      jam_mulai: normalizeTime(jam_mulai.trim()),
      jam_selesai: normalizeTime(jam_selesai.trim()),
      lokasi: lokasi.trim()
    };

    if (await hasOverlap({ ...data, excludeId: jadwal.id })) {
      return res.status(409).json({
        message: 'Rentang waktu tumpang tindih dengan slot lain pada tanggal dan lokasi yang sama'
      });
    }

    await jadwal.update(data);
    res.json({ message: 'Jadwal berhasil diperbarui', data: jadwal });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/jadwals/:id (REQ-32, REQ-33)
const deleteJadwal = async (req, res, next) => {
  try {
    const jadwal = await db.Jadwal.findByPk(req.params.id);
    if (!jadwal) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });

    if (jadwal.status === STATUS_SLOT.TERPESAN) {
      return res.status(409).json({ message: 'Slot yang berstatus Terpesan tidak dapat dihapus' });
    }

    const jumlahBooking = await db.Booking.count({ where: { jadwal_id: jadwal.id } });
    if (jumlahBooking > 0) {
      return res.status(409).json({
        message: 'Slot tidak dapat dihapus karena masih direferensikan oleh data Booking'
      });
    }

    await jadwal.destroy();
    res.json({ message: 'Jadwal berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllJadwals, getJadwalById, createJadwal, updateJadwal, deleteJadwal };

const { Op } = require('sequelize');
const { db } = require('../models');
const {
  ROLE,
  STATUS_BOOKING,
  STATUS_PEMBAYARAN
} = require('../constants/status');
const { isBlank, isPositiveInt } = require('../utils/validator');
const { removeFileSafe } = require('../middlewares/upload.middleware');

const METODE_VALID = ['Transfer Bank', 'E-Wallet', 'QRIS'];
const STATUS_VALID = Object.values(STATUS_PEMBAYARAN);

// Customer hanya boleh mengakses pembayaran milik Booking-nya sendiri (NFR-12)
const buildInclude = (req, kodeBooking) => {
  const bookingWhere = {};
  if (req.user.role === ROLE.CUSTOMER) bookingWhere.user_id = req.user.id;
  if (!isBlank(kodeBooking)) bookingWhere.kode_booking = { [Op.like]: `%${kodeBooking.trim()}%` };

  return [
    {
      model: db.Booking,
      ...(Object.keys(bookingWhere).length > 0 && { where: bookingWhere }),
      include: [
        { model: db.Paket },
        { model: db.Jadwal },
        { model: db.User, attributes: ['id', 'nama', 'email'] }
      ]
    }
  ];
};

// GET /api/pembayarans?search=&metode=&status= (REQ-58, REQ-59, REQ-61)
const getAllPembayarans = async (req, res, next) => {
  try {
    const { search, metode, status } = req.query;
    const where = {};

    if (!isBlank(metode)) {
      if (!METODE_VALID.includes(metode)) {
        return res.status(400).json({ message: 'Metode pembayaran tidak valid' });
      }
      where.metode = metode;
    }
    if (!isBlank(status)) {
      if (!STATUS_VALID.includes(status)) {
        return res.status(400).json({ message: 'Status pembayaran tidak valid' });
      }
      where.status = status;
    }

    const pembayarans = await db.Pembayaran.findAll({
      where,
      include: buildInclude(req, search),
      order: [['created_at', 'DESC'], ['id', 'DESC']]
    });

    res.json({ message: 'Berhasil mengambil daftar pembayaran', data: pembayarans });
  } catch (error) {
    next(error);
  }
};

// GET /api/pembayarans/:id (REQ-60, REQ-65)
const getPembayaranById = async (req, res, next) => {
  try {
    const pembayaran = await db.Pembayaran.findOne({
      where: { id: req.params.id },
      include: buildInclude(req)
    });
    if (!pembayaran) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });

    res.json({ message: 'Berhasil mengambil detail pembayaran', data: pembayaran });
  } catch (error) {
    next(error);
  }
};

// POST /api/pembayarans (REQ-50 s.d. REQ-54, REQ-57, REQ-64)
const createPembayaran = async (req, res, next) => {
  const uploadedPath = req.file ? `uploads/bukti/${req.file.filename}` : null;
  const gagal = (status, message) => {
    removeFileSafe(uploadedPath);
    return res.status(status).json({ message });
  };

  try {
    const { booking_id, metode } = req.body;

    if (!isPositiveInt(booking_id)) return gagal(400, 'Booking wajib dipilih');
    if (!METODE_VALID.includes(metode)) {
      return gagal(400, 'Metode pembayaran harus Transfer Bank, E-Wallet, atau QRIS');
    }
    if (!req.file) return gagal(400, 'Bukti pembayaran wajib diunggah (JPG/PNG, maksimal 2 MB)');

    const booking = await db.Booking.findOne({
      where: { id: booking_id, user_id: req.user.id },
      include: [{ model: db.Paket }]
    });
    if (!booking) return gagal(404, 'Booking tidak ditemukan');

    if (booking.status !== STATUS_BOOKING.MENUNGGU_PEMBAYARAN) {
      return gagal(409, `Booking berstatus ${booking.status} tidak dapat dibayar`);
    }

    const menunggu = await db.Pembayaran.count({
      where: { booking_id: booking.id, status: STATUS_PEMBAYARAN.MENUNGGU_VERIFIKASI }
    });
    if (menunggu > 0) {
      return gagal(409, 'Pembayaran sebelumnya masih menunggu verifikasi Admin');
    }

    const pembayaran = await db.Pembayaran.create({
      booking_id: booking.id,
      metode,
      jumlah: booking.Paket.harga, // nominal otomatis dari harga paket (REQ-51)
      status: STATUS_PEMBAYARAN.MENUNGGU_VERIFIKASI,
      bukti_bayar: uploadedPath
    });

    res.status(201).json({ message: 'Bukti pembayaran berhasil dikirim', data: pembayaran });
  } catch (error) {
    removeFileSafe(uploadedPath);
    next(error);
  }
};

// PUT /api/pembayarans/:id (Admin, REQ-62, REQ-63, REQ-64)
const verifikasiPembayaran = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const { status, catatan_admin } = req.body;

    if (![STATUS_PEMBAYARAN.LUNAS, STATUS_PEMBAYARAN.DITOLAK].includes(status)) {
      await t.rollback();
      return res.status(400).json({ message: 'Status harus Lunas atau Ditolak' });
    }
    if (status === STATUS_PEMBAYARAN.DITOLAK && isBlank(catatan_admin)) {
      await t.rollback();
      return res.status(400).json({ message: 'Alasan penolakan wajib diisi' });
    }
    if (!isBlank(catatan_admin) && String(catatan_admin).length > 255) {
      await t.rollback();
      return res.status(400).json({ message: 'Catatan maksimal 255 karakter' });
    }

    const pembayaran = await db.Pembayaran.findByPk(req.params.id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });
    if (!pembayaran) {
      await t.rollback();
      return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });
    }
    if (pembayaran.status !== STATUS_PEMBAYARAN.MENUNGGU_VERIFIKASI) {
      await t.rollback();
      return res.status(409).json({
        message: `Pembayaran berstatus ${pembayaran.status} tidak dapat diverifikasi lagi`
      });
    }

    if (status === STATUS_PEMBAYARAN.LUNAS) {
      const booking = await db.Booking.findByPk(pembayaran.booking_id, {
        transaction: t,
        lock: t.LOCK.UPDATE
      });
      if (booking.status !== STATUS_BOOKING.MENUNGGU_PEMBAYARAN) {
        await t.rollback();
        return res.status(409).json({
          message: `Booking berstatus ${booking.status}, pembayaran tidak dapat dilunasi`
        });
      }
      await booking.update({ status: STATUS_BOOKING.TERKONFIRMASI }, { transaction: t });
    }

    // Jika Ditolak, status Booking tetap Menunggu Pembayaran agar Customer bisa unggah ulang
    await pembayaran.update(
      {
        status,
        catatan_admin: isBlank(catatan_admin) ? null : String(catatan_admin).trim()
      },
      { transaction: t }
    );
    await t.commit();

    res.json({ message: `Pembayaran ditetapkan ${status}`, data: pembayaran });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

// DELETE /api/pembayarans/:id (Admin, REQ-66)
const deletePembayaran = async (req, res, next) => {
  try {
    const pembayaran = await db.Pembayaran.findByPk(req.params.id);
    if (!pembayaran) return res.status(404).json({ message: 'Pembayaran tidak ditemukan' });

    if (pembayaran.status !== STATUS_PEMBAYARAN.DITOLAK) {
      return res.status(409).json({ message: 'Hanya pembayaran berstatus Ditolak yang dapat dihapus' });
    }

    const bukti = pembayaran.bukti_bayar;
    await pembayaran.destroy();
    removeFileSafe(bukti);

    res.json({ message: 'Pembayaran berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllPembayarans,
  getPembayaranById,
  createPembayaran,
  verifikasiPembayaran,
  deletePembayaran
};

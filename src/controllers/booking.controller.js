const { Op } = require('sequelize');
const { db } = require('../models');
const { ROLE, STATUS_BOOKING, STATUS_SLOT } = require('../constants/status');
const { isBlank, isPositiveInt } = require('../utils/validator');

const STATUS_VALID = Object.values(STATUS_BOOKING);

// Relasi yang disertakan pada daftar dan detail Booking (REQ-44)
const buildInclude = ({ userWhere, jadwalWhere } = {}) => [
  { model: db.User, attributes: ['id', 'nama', 'email'], ...(userWhere && { where: userWhere }) },
  { model: db.Paket },
  { model: db.Jadwal, ...(jadwalWhere && { where: jadwalWhere }) },
  { model: db.Pembayaran }
];

// Waktu mulai sesi dalam WIB (SRS 6.3)
const sesiSudahMulai = (jadwal) => {
  const mulai = new Date(`${jadwal.tanggal}T${jadwal.jam_mulai}+07:00`);
  return mulai.getTime() <= Date.now();
};

// Format kode: BK + YYYYMMDD + nomor urut 4 digit (kamus data bookings)
const generateKodeBooking = async (transaction) => {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const tgl = wib.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `BK${tgl}-`;

  const terakhir = await db.Booking.findOne({
    where: { kode_booking: { [Op.like]: `${prefix}%` } },
    order: [['kode_booking', 'DESC']],
    transaction,
    lock: transaction.LOCK.UPDATE
  });

  const urut = terakhir ? parseInt(terakhir.kode_booking.slice(prefix.length), 10) + 1 : 1;
  return `${prefix}${String(urut).padStart(4, '0')}`;
};

// Mengambil Booking; Customer hanya boleh melihat miliknya (NFR-12)
const findAccessibleBooking = async (req, options = {}) => {
  const where = { id: req.params.id };
  if (req.user.role === ROLE.CUSTOMER) where.user_id = req.user.id;
  return db.Booking.findOne({ where, ...options });
};

// GET /api/bookings (REQ-42, REQ-43, REQ-49)
const getAllBookings = async (req, res, next) => {
  try {
    const { search, tanggal, status, nama } = req.query;
    const where = {};
    let jadwalWhere;
    let userWhere;

    if (req.user.role === ROLE.CUSTOMER) where.user_id = req.user.id;

    if (!isBlank(search)) where.kode_booking = { [Op.like]: `%${search.trim()}%` };

    if (!isBlank(status)) {
      if (!STATUS_VALID.includes(status)) {
        return res.status(400).json({ message: 'Status Booking tidak valid' });
      }
      where.status = status;
    }

    if (!isBlank(tanggal)) jadwalWhere = { tanggal: tanggal.trim() };

    // Pencarian nama pelanggan hanya untuk Admin
    if (req.user.role === ROLE.ADMIN && !isBlank(nama)) {
      userWhere = { nama: { [Op.like]: `%${nama.trim()}%` } };
    }

    const bookings = await db.Booking.findAll({
      where,
      include: buildInclude({ userWhere, jadwalWhere }),
      order: [['created_at', 'DESC'], ['id', 'DESC']]
    });

    res.json({ message: 'Berhasil mengambil daftar booking', data: bookings });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/:id (REQ-44)
const getBookingById = async (req, res, next) => {
  try {
    const booking = await findAccessibleBooking(req, { include: buildInclude() });
    if (!booking) return res.status(404).json({ message: 'Booking tidak ditemukan' });

    res.json({ message: 'Berhasil mengambil detail booking', data: booking });
  } catch (error) {
    next(error);
  }
};

// POST /api/bookings (REQ-38 s.d. REQ-41, REQ-37, NFR-7)
const createBooking = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const { paket_id, jadwal_id, catatan } = req.body;

    if (!isPositiveInt(paket_id)) {
      await t.rollback();
      return res.status(400).json({ message: 'Paket wajib dipilih' });
    }
    if (!isPositiveInt(jadwal_id)) {
      await t.rollback();
      return res.status(400).json({ message: 'Slot jadwal wajib dipilih' });
    }
    if (!isBlank(catatan) && String(catatan).length > 255) {
      await t.rollback();
      return res.status(400).json({ message: 'Catatan maksimal 255 karakter' });
    }

    const paket = await db.Paket.findByPk(paket_id, { transaction: t });
    if (!paket) {
      await t.rollback();
      return res.status(404).json({ message: 'Paket tidak ditemukan' });
    }

    // Kunci baris slot agar dua permintaan bersamaan tidak lolos keduanya (REQ-37)
    const jadwal = await db.Jadwal.findByPk(jadwal_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!jadwal) {
      await t.rollback();
      return res.status(404).json({ message: 'Slot jadwal tidak ditemukan' });
    }
    if (jadwal.status !== STATUS_SLOT.TERSEDIA) {
      await t.rollback();
      return res.status(409).json({ message: 'Slot sudah dipesan, silakan pilih slot lain' });
    }
    if (sesiSudahMulai(jadwal)) {
      await t.rollback();
      return res.status(400).json({ message: 'Slot tersebut sudah lewat waktunya' });
    }

    const kode = await generateKodeBooking(t);
    const booking = await db.Booking.create(
      {
        kode_booking: kode,
        user_id: req.user.id,
        paket_id: paket.id,
        jadwal_id: jadwal.id,
        status: STATUS_BOOKING.MENUNGGU_PEMBAYARAN,
        catatan: isBlank(catatan) ? null : String(catatan).trim()
      },
      { transaction: t }
    );

    await jadwal.update({ status: STATUS_SLOT.TERPESAN }, { transaction: t });
    await t.commit();

    const hasil = await db.Booking.findByPk(booking.id, { include: buildInclude() });
    res.status(201).json({
      message: 'Booking berhasil dibuat',
      data: { ...hasil.toJSON(), total_harga: paket.harga }
    });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

// Logika pembatalan bersama Customer dan Admin (REQ-45, REQ-46, NFR-7)
const batalkanBooking = async (req, res, next) => {
  const t = await db.sequelize.transaction();
  try {
    const booking = await findAccessibleBooking(req, { transaction: t, lock: t.LOCK.UPDATE });
    if (!booking) {
      await t.rollback();
      return res.status(404).json({ message: 'Booking tidak ditemukan' });
    }

    const bisaDibatalkan = [
      STATUS_BOOKING.MENUNGGU_PEMBAYARAN,
      STATUS_BOOKING.TERKONFIRMASI
    ].includes(booking.status);
    if (!bisaDibatalkan) {
      await t.rollback();
      return res.status(409).json({ message: `Booking berstatus ${booking.status} tidak dapat dibatalkan` });
    }

    const jadwal = await db.Jadwal.findByPk(booking.jadwal_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (sesiSudahMulai(jadwal)) {
      await t.rollback();
      return res.status(409).json({ message: 'Booking tidak dapat dibatalkan karena sesi sudah dimulai' });
    }

    await booking.update({ status: STATUS_BOOKING.DIBATALKAN }, { transaction: t });
    await jadwal.update({ status: STATUS_SLOT.TERSEDIA }, { transaction: t });
    await t.commit();

    res.json({ message: 'Booking berhasil dibatalkan', data: booking });
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

// PUT /api/bookings/:id (Admin, REQ-47). Transisi lain ditolak.
const updateStatusBooking = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUS_VALID.includes(status)) {
      return res.status(400).json({ message: 'Status Booking tidak valid' });
    }

    // Pembatalan memakai aturan yang sama dengan endpoint batal
    if (status === STATUS_BOOKING.DIBATALKAN) return batalkanBooking(req, res, next);

    const booking = await db.Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking tidak ditemukan' });

    // Satu-satunya transisi manual Admin selain batal: Terkonfirmasi -> Selesai.
    // Menunggu Pembayaran -> Terkonfirmasi hanya terjadi otomatis lewat verifikasi pembayaran.
    const diizinkan =
      booking.status === STATUS_BOOKING.TERKONFIRMASI && status === STATUS_BOOKING.SELESAI;
    if (!diizinkan) {
      return res.status(409).json({
        message: `Perubahan status dari ${booking.status} ke ${status} tidak diizinkan`
      });
    }

    await booking.update({ status });
    res.json({ message: 'Status booking berhasil diperbarui', data: booking });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/bookings/:id (Admin, REQ-48)
const deleteBooking = async (req, res, next) => {
  try {
    const booking = await db.Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking tidak ditemukan' });

    if (booking.status !== STATUS_BOOKING.DIBATALKAN) {
      return res.status(409).json({ message: 'Hanya Booking berstatus Dibatalkan yang dapat dihapus' });
    }

    await booking.destroy(); // pembayaran terkait ikut terhapus (ON DELETE CASCADE)
    res.json({ message: 'Booking berhasil dihapus' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllBookings,
  getBookingById,
  createBooking,
  batalkanBooking,
  updateStatusBooking,
  deleteBooking
};

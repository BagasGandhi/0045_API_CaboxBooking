// Nilai status dan role harus persis sama dengan SRS (Appendix B.2 dan B.3).
module.exports = {
  ROLE: { ADMIN: 'Admin', CUSTOMER: 'Customer' },

  STATUS_BOOKING: {
    MENUNGGU_PEMBAYARAN: 'Menunggu Pembayaran',
    TERKONFIRMASI: 'Terkonfirmasi',
    SELESAI: 'Selesai',
    DIBATALKAN: 'Dibatalkan'
  },

  STATUS_PEMBAYARAN: {
    MENUNGGU_VERIFIKASI: 'Menunggu Verifikasi',
    LUNAS: 'Lunas',
    DITOLAK: 'Ditolak'
  },

  STATUS_SLOT: { TERSEDIA: 'Tersedia', TERPESAN: 'Terpesan' }
};

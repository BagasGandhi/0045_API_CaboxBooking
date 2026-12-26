const express = require('express');
const {
  getAllPembayarans,
  getPembayaranById,
  createPembayaran,
  verifikasiPembayaran,
  deletePembayaran
} = require('../controllers/pembayaran.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadBuktiBayar } = require('../middlewares/upload.middleware');
const { ROLE } = require('../constants/status');

const router = express.Router();

router.use(authenticate);

router.get('/', getAllPembayarans);
router.get('/:id', getPembayaranById);

router.post('/', authorize(ROLE.CUSTOMER), uploadBuktiBayar, createPembayaran);

router.put('/:id', authorize(ROLE.ADMIN), verifikasiPembayaran);
router.delete('/:id', authorize(ROLE.ADMIN), deletePembayaran);

module.exports = router;

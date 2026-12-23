const express = require('express');
const {
  getAllPakets,
  getPaketById,
  createPaket,
  updatePaket,
  deletePaket
} = require('../controllers/paket.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadPaketFoto } = require('../middlewares/upload.middleware');
const { ROLE } = require('../constants/status');

const router = express.Router();

router.use(authenticate);

// Semua pengguna terautentikasi dapat melihat dan mencari paket
router.get('/', getAllPakets);
router.get('/:id', getPaketById);

// Khusus Admin
router.post('/', authorize(ROLE.ADMIN), uploadPaketFoto, createPaket);
router.put('/:id', authorize(ROLE.ADMIN), uploadPaketFoto, updatePaket);
router.delete('/:id', authorize(ROLE.ADMIN), deletePaket);

module.exports = router;

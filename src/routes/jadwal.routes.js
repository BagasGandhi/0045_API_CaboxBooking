const express = require('express');
const {
  getAllJadwals,
  getJadwalById,
  createJadwal,
  updateJadwal,
  deleteJadwal
} = require('../controllers/jadwal.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLE } = require('../constants/status');

const router = express.Router();

router.use(authenticate);

router.get('/', getAllJadwals);
router.get('/:id', getJadwalById);

router.post('/', authorize(ROLE.ADMIN), createJadwal);
router.put('/:id', authorize(ROLE.ADMIN), updateJadwal);
router.delete('/:id', authorize(ROLE.ADMIN), deleteJadwal);

module.exports = router;

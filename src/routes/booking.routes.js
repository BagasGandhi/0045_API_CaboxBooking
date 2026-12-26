const express = require('express');
const {
  getAllBookings,
  getBookingById,
  createBooking,
  batalkanBooking,
  updateStatusBooking,
  deleteBooking
} = require('../controllers/booking.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLE } = require('../constants/status');

const router = express.Router();

router.use(authenticate);

router.get('/', getAllBookings);
router.get('/:id', getBookingById);

router.post('/', authorize(ROLE.CUSTOMER), createBooking);
router.put('/:id/batal', authorize(ROLE.CUSTOMER, ROLE.ADMIN), batalkanBooking);

router.put('/:id', authorize(ROLE.ADMIN), updateStatusBooking);
router.delete('/:id', authorize(ROLE.ADMIN), deleteBooking);

module.exports = router;

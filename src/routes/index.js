const express = require('express');
const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const userRoutes = require('./user.routes');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ message: 'Cabox Booking API' });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/users', userRoutes);
// Route fitur lain (pakets, jadwals, bookings, pembayarans) ditambahkan bertahap.

module.exports = router;

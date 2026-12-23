const express = require('express');
const authRoutes = require('./auth.routes');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({ message: 'Cabox Booking API' });
});

router.use('/auth', authRoutes);
// Route fitur lain (profile, users, pakets, jadwals, bookings, pembayarans) ditambahkan bertahap.

module.exports = router;

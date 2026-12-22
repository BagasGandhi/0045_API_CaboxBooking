const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ message: 'Cabox Booking API' });
});

// Route fitur (auth, users, pakets, jadwals, bookings, pembayarans) ditambahkan bertahap.

module.exports = router;

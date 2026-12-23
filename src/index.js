require('dotenv').config();
const path = require('path');
const express = require('express');
const { db, connectDB } = require('./models');
const routes = require('./routes');

const app = express();
app.use(express.json());
// Menyajikan file gambar unggahan (foto paket dan bukti bayar)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/health', async (req, res) => {
  try {
    await db.sequelize.authenticate();
    res.status(200).json({
      status: 'UP',
      database: 'Connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'DOWN',
      database: 'Disconnected',
      message: 'Koneksi database gagal',
      timestamp: new Date().toISOString()
    });
  }
});

app.use('/api', routes);

// Endpoint tidak ditemukan
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan' });
});

// Penanganan error umum: tanpa stack trace atau detail SQL ke klien (NFR-8)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server' });
});

connectDB();

const PORT = process.env.PORT || 3000;
// 0.0.0.0 agar bisa diakses dari HP lewat IP laptop di jaringan yang sama
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server berjalan di port ${PORT}`);
});

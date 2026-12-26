# 0045_API_CaboxBooking

REST API untuk aplikasi **Cabox Booking** (reservasi dan manajemen photobox), mata kuliah Pengembangan Aplikasi Mobile.
Stack: Node.js, Express, Sequelize, MySQL/MariaDB (XAMPP).

## Menjalankan

1. Nyalakan MySQL di XAMPP, lalu buat database `cabox_booking`.
2. Salin `.env.example` menjadi `.env`, lalu sesuaikan isinya.
3. Instal dan jalankan:

```bash
npm install
npm run db:sync   # membuat tabel
npm run db:seed   # membuat akun Admin pertama (dari ADMIN_* di .env)
npm run dev
```

Perintah database lain: `npm run db:reset` menghapus semua tabel lalu membuatnya ulang (hanya untuk pengembangan).

Cek server: `GET http://localhost:3000/health`.
Dari emulator Android, alamat laptop adalah `http://10.0.2.2:3000/api/`.

## Status fitur

- [x] Fondasi server, koneksi database, `/health`
- [x] Model lima tabel (users, pakets, jadwals, bookings, pembayarans) dan seeding Admin
- [x] Autentikasi JWT (register, login, refresh, logout) dan role
- [x] Users dan Profil
- [x] Paket
- [x] Jadwal
- [x] Booking
- [ ] Pembayaran

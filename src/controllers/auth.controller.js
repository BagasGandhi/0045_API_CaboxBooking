const bcrypt = require('bcrypt');
const { db } = require('../models');
const { ROLE } = require('../constants/status');
const { isBlank, isValidEmail } = require('../utils/validator');
const { toUserResponse } = require('../utils/userResponse');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken
} = require('../utils/token');

// Membuat pasangan token baru dan menyimpan hash Refresh Token di DB
const issueTokens = async (user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await user.update({ refresh_token: hashToken(refreshToken) });
  return { access_token: accessToken, refresh_token: refreshToken };
};

// POST /api/auth/register (REQ-1 s.d. REQ-4)
const register = async (req, res, next) => {
  try {
    const { nama, email, password, konfirmasi_password } = req.body;

    if (isBlank(nama)) return res.status(400).json({ message: 'Nama wajib diisi' });
    if (!isValidEmail(email)) return res.status(400).json({ message: 'Format email tidak valid' });
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Kata sandi minimal 6 karakter' });
    }
    if (password !== konfirmasi_password) {
      return res.status(400).json({ message: 'Konfirmasi kata sandi tidak sama' });
    }

    const emailBersih = email.trim().toLowerCase();
    const sudahAda = await db.User.findOne({ where: { email: emailBersih } });
    if (sudahAda) return res.status(409).json({ message: 'Email sudah terdaftar' });

    const user = await db.User.create({
      nama: nama.trim(),
      email: emailBersih,
      password: await bcrypt.hash(password, 10),
      role: ROLE.CUSTOMER // registrasi mandiri selalu Customer
    });

    res.status(201).json({ message: 'Registrasi berhasil, silakan login', data: toUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login (REQ-5, REQ-6)
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!isValidEmail(email) || isBlank(password)) {
      return res.status(400).json({ message: 'Email dan kata sandi wajib diisi' });
    }

    const user = await db.User.findOne({ where: { email: email.trim().toLowerCase() } });
    const cocok = user && (await bcrypt.compare(password, user.password));
    if (!cocok) return res.status(401).json({ message: 'Email atau kata sandi salah' });

    const tokens = await issueTokens(user);
    res.json({ message: 'Login berhasil', data: { ...tokens, user: toUserResponse(user) } });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/refresh (REQ-8, REQ-9)
const refresh = async (req, res, next) => {
  try {
    const { refresh_token: refreshToken } = req.body;
    if (isBlank(refreshToken)) return res.status(401).json({ message: 'Refresh token wajib dikirim' });

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch (e) {
      return res.status(401).json({ message: 'Sesi berakhir, silakan login ulang' });
    }

    const user = await db.User.findByPk(payload.id);
    // Token harus sama dengan yang tersimpan (logout / login di tempat lain membatalkannya)
    if (!user || user.refresh_token !== hashToken(refreshToken)) {
      return res.status(401).json({ message: 'Sesi berakhir, silakan login ulang' });
    }

    const tokens = await issueTokens(user); // rotasi refresh token
    res.json({ message: 'Token diperbarui', data: tokens });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout (REQ-10)
const logout = async (req, res, next) => {
  try {
    await db.User.update({ refresh_token: null }, { where: { id: req.user.id } });
    res.json({ message: 'Logout berhasil' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, refresh, logout };

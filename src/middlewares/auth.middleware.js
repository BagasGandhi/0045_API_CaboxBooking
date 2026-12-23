const { verifyAccessToken } = require('../utils/token');

// Memastikan request membawa Access Token valid (REQ-7).
// Token tidak ada / kedaluwarsa -> 401 agar klien memicu refresh (REQ-8).
const authenticate = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Silakan login terlebih dahulu' });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Sesi berakhir, silakan login ulang' });
  }
};

// RBAC di server (REQ-12, NFR-12): peran tidak berhak -> 403
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke fitur ini' });
  }
  next();
};

module.exports = { authenticate, authorize };

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const ALLOWED_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png'
};
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB (REQ-53, NFR-14)

const createUploader = (subFolder) => {
  const targetDir = path.join(process.cwd(), 'uploads', subFolder);

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (req, file, cb) => {
      const ext = ALLOWED_MIME[file.mimetype] || '.jpg';
      const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, randomName);
    }
  });

  const fileFilter = (req, file, cb) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      const err = new Error('Format file harus JPG atau PNG');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  };

  const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_SIZE_BYTES }
  });

  return (fieldName) => (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Ukuran file maksimal 2 MB' });
      }
      if (err.status === 400) {
        return res.status(400).json({ message: err.message });
      }
      return res.status(400).json({ message: 'Gagal mengunggah file' });
    });
  };
};

// Hapus file lokal di server secara aman (abaikan jika file tidak ada)
const removeFileSafe = (relativePath) => {
  if (!relativePath) return;
  const fullPath = path.join(process.cwd(), relativePath);
  fs.unlink(fullPath, () => {});
};

const uploadPaketFoto = createUploader('pakets')('foto');
const uploadBuktiBayar = createUploader('bukti')('bukti_bayar');

module.exports = { uploadPaketFoto, uploadBuktiBayar, removeFileSafe };

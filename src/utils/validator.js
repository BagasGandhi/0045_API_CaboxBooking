// Validasi sisi server (NFR-6). Setiap fungsi mengembalikan pesan error atau null.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

const isValidEmail = (email) => !isBlank(email) && EMAIL_REGEX.test(String(email).trim());

const isPositiveInt = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
};

module.exports = { isBlank, isValidEmail, isPositiveInt };

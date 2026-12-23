// Data user yang aman dikirim ke klien (tanpa password dan refresh_token)
const toUserResponse = (user) => ({
  id: user.id,
  nama: user.nama,
  email: user.email,
  role: user.role,
  created_at: user.created_at ?? user.createdAt
});

module.exports = { toUserResponse };

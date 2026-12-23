const express = require('express');
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { ROLE } = require('../constants/status');

const router = express.Router();

// Semua endpoint /api/users khusus Admin (REQ-12, REQ-13 s.d. REQ-18)
router.use(authenticate, authorize(ROLE.ADMIN));

router.get('/', getAllUsers);
router.get('/:id', getUserById);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;

const express = require('express');
const { getProfile, updateProfile } = require('../controllers/profile.controller');
const { authenticate } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate);
router.get('/', getProfile);
router.put('/', updateProfile);

module.exports = router;

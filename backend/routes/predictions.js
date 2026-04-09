const express = require('express');
const { protect } = require('../middleware/auth');
const {
  predictionHealth,
  predictDiabetes,
  predictHeart,
  predictMaternal,
  predictFetal
} = require('../controllers/prediction');

const router = express.Router();

router.get('/health', predictionHealth);
router.post('/diabetes', protect, predictDiabetes);
router.post('/heart', protect, predictHeart);
router.post('/maternal', protect, predictMaternal);
router.post('/fetal', protect, predictFetal);

module.exports = router;

const express = require('express');
const { protect } = require('../middleware/auth');
const { sendChatbotMessage, chatbotHealth } = require('../controllers/chatbot');

const router = express.Router();

router.get('/health', chatbotHealth);
router.post('/message', protect, sendChatbotMessage);

module.exports = router;

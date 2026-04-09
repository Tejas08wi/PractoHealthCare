const CHATBOT_API_URL = process.env.CHATBOT_API_URL || 'http://127.0.0.1:8000';

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
};

// @desc    Send message to Python chatbot service
// @route   POST /api/chatbot/message
// @access  Private
exports.sendChatbotMessage = async (req, res) => {
  try {
    const { message, sessionId } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Message is required'
      });
    }

    const resolvedSessionId =
      typeof sessionId === 'string' && sessionId.trim()
        ? sessionId.trim()
        : `user-${req.user._id}`;

    const chatbotResponse = await fetch(`${CHATBOT_API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: message.trim(),
        session_id: resolvedSessionId
      })
    });

    const chatbotPayload = await parseJsonSafely(chatbotResponse);

    if (!chatbotResponse.ok || !chatbotPayload) {
      return res.status(502).json({
        status: 'error',
        message: chatbotPayload?.detail || 'Chatbot service is unavailable'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: {
        reply: chatbotPayload.reply,
        sessionId: chatbotPayload.session_id || resolvedSessionId
      }
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Failed to contact chatbot service',
      details: error.message
    });
  }
};

// @desc    Check chatbot service health
// @route   GET /api/chatbot/health
// @access  Public
exports.chatbotHealth = async (req, res) => {
  try {
    const chatbotResponse = await fetch(`${CHATBOT_API_URL}/health`);
    const chatbotPayload = await parseJsonSafely(chatbotResponse);

    if (!chatbotResponse.ok) {
      return res.status(502).json({
        status: 'error',
        message: 'Chatbot service is unavailable',
        data: chatbotPayload
      });
    }

    return res.status(200).json({
      status: 'success',
      data: chatbotPayload
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Failed to check chatbot health',
      details: error.message
    });
  }
};

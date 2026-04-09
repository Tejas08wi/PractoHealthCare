const PREDICTION_API_URL = process.env.PREDICTION_API_URL || 'http://127.0.0.1:8100';
const MATERNAL_FETAL_API_URL = process.env.MATERNAL_FETAL_API_URL || 'http://127.0.0.1:8200';

const parseJsonSafely = async (response) => {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
};

exports.predictDiabetes = async (req, res) => {
  try {
    const response = await fetch(`${PREDICTION_API_URL}/predict/diabetes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {})
    });

    const payload = await parseJsonSafely(response);

    if (!response.ok || !payload) {
      return res.status(502).json({
        status: 'error',
        message: payload?.detail || 'Prediction service unavailable'
      });
    }

    return res.status(200).json({ status: 'success', data: payload });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.predictHeart = async (req, res) => {
  try {
    const response = await fetch(`${PREDICTION_API_URL}/predict/heart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {})
    });

    const payload = await parseJsonSafely(response);

    if (!response.ok || !payload) {
      return res.status(502).json({
        status: 'error',
        message: payload?.detail || 'Prediction service unavailable'
      });
    }

    return res.status(200).json({ status: 'success', data: payload });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.predictMaternal = async (req, res) => {
  try {
    const response = await fetch(`${MATERNAL_FETAL_API_URL}/predict/maternal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {})
    });

    const payload = await parseJsonSafely(response);

    if (!response.ok || !payload) {
      return res.status(502).json({
        status: 'error',
        message: payload?.detail || 'Maternal prediction service unavailable'
      });
    }

    return res.status(200).json({ status: 'success', data: payload });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.predictFetal = async (req, res) => {
  try {
    const response = await fetch(`${MATERNAL_FETAL_API_URL}/predict/fetal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {})
    });

    const payload = await parseJsonSafely(response);

    if (!response.ok || !payload) {
      return res.status(502).json({
        status: 'error',
        message: payload?.detail || 'Fetal prediction service unavailable'
      });
    }

    return res.status(200).json({ status: 'success', data: payload });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

exports.predictionHealth = async (req, res) => {
  try {
    const response = await fetch(`${PREDICTION_API_URL}/health`);
    const payload = await parseJsonSafely(response);

    if (!response.ok) {
      return res.status(502).json({ status: 'error', data: payload });
    }

    return res.status(200).json({ status: 'success', data: payload });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

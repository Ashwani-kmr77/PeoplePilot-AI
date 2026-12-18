const { aiServiceUrl, aiServiceToken } = require('../config/env');
async function callAI(path, options = {}) {
  const response = await fetch(`${aiServiceUrl}${path}`, {
    ...options,
    headers: { 'X-AI-Service-Token': aiServiceToken, ...(options.headers || {}) }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.detail || payload.message || `AI service failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}
module.exports = { callAI };

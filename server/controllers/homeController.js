const homeService = require('../services/homeService');
const { getRequestLanguage } = require('../utils/language');

// Повертає персональні рекомендації для домашньої сторінки, виключаючи вже улюблені рецепти.
async function getRecommendations(req, res) {
  try {
    const result = await homeService.getHomeRecommendationsForUser(req.user, req.query);
    res.json(result);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server error');
  }
}

// Повертає коротку щоденну AI-підказку для блоку на home page.
async function getDailySuggestion(req, res) {
  try {
    const result = await homeService.getDailySuggestionForUser(req.user, getRequestLanguage(req));
    res.json(result);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server error');
  }
}

module.exports = {
  getRecommendations,
  getDailySuggestion
};

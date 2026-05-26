const recipeService = require('../services/recipeService');
const { getRequestLanguage } = require('../utils/language');

// Повертає повний список улюблених рецептів у форматі, зручному для сторінки Favorites.
async function getFavorites(req, res) {
  try {
    const result = await recipeService.getFavoriteRecipesForUser(req.user, req.query);
    res.json(result);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server error');
  }
}

// Повертає AI-ready insight для конкретного рецепта.
async function getRecipeInsight(req, res) {
  try {
    const result = await recipeService.getRecipeInsightById(req.params.id, getRequestLanguage(req));
    res.json(result);
  } catch (err) {
    if (err.message === 'Recipe not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server error');
  }
}

module.exports = {
  getFavorites,
  getRecipeInsight
};

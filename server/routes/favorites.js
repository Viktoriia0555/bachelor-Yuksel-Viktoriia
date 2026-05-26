const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const recipeController = require('../controllers/recipeController');

// Повертає список улюблених рецептів окремим endpoint'ом для сторінки Favorites.
router.get('/', auth, recipeController.getFavorites);

module.exports = router;

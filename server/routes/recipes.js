const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const auth = require('../middleware/authMiddleware');
const User = require('../models/User');
const recipeController = require('../controllers/recipeController');

// @route   GET api/recipes
// @desc    Отримати всі рецепти з фільтрацією та пагінацією
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      search,
      category,
      diet,
      minTime,
      maxTime,
      minCalories,
      maxCalories,
      difficulty,
      goals,
      allergens,
      excludeIds
    } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { ingredients: { $regex: search, $options: 'i' } }
      ];
    }

    if (category) query.category = category;
    if (diet) query.dietaryParams = diet;
    if (difficulty) query.difficulty = difficulty;

    if (goals) {
      const goalsArray = goals.split(',');
      query.goals = { $in: goalsArray };
    }

    if (minTime || maxTime) {
      query.prepTime = {};
      if (minTime) query.prepTime.$gte = parseInt(minTime, 10);
      if (maxTime) query.prepTime.$lte = parseInt(maxTime, 10);
    }

    if (minCalories || maxCalories) {
      query.calories = {};
      if (minCalories) query.calories.$gte = parseInt(minCalories, 10);
      if (maxCalories) query.calories.$lte = parseInt(maxCalories, 10);
    }

    if (allergens) {
      const excludedAllergens = allergens.split(',');
      query.allergens = { $nin: excludedAllergens };
    }

    // При ручному заповненні меню прибирає з пошуку рецепти, які вже використані у поточному тижні.
    if (excludeIds) {
      const excludedRecipeIds = excludeIds
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);

      if (excludedRecipeIds.length > 0) {
        query._id = { $nin: excludedRecipeIds };
      }
    }

    const recipes = await Recipe.find(query)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ title: 1 });

    const count = await Recipe.countDocuments(query);

    res.json({
      recipes,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page, 10),
      totalRecipes: count
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Помилка сервера при отриманні рецептів');
  }
});

// @route   GET api/recipes/:id
// @desc    Отримати деталі одного рецепта
router.get('/:id/insight', auth, recipeController.getRecipeInsight);

router.get('/:id', async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Рецепт не знайдено' });
    res.json(recipe);
  } catch (err) {
    res.status(500).send('Помилка сервера');
  }
});

// @route   POST api/recipes/:id/favorite
// @desc    Додати/видалити рецепт з улюблених
router.post('/:id/favorite', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user);
    const recipeId = req.params.id;

    const isFavorite = user.favorites.includes(recipeId);

    if (isFavorite) {
      user.favorites = user.favorites.filter((id) => id.toString() !== recipeId);
    } else {
      user.favorites.push(recipeId);
    }

    await user.save();
    res.json({ favorites: user.favorites, isFavorite: !isFavorite });
  } catch (err) {
    res.status(500).send('Помилка при оновленні списку обраного');
  }
});

module.exports = router;

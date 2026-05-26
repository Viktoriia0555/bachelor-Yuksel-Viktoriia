const Recipe = require('../models/Recipe');
const User = require('../models/User');
const { buildRecipeQueryVariantsFromUser } = require('./menuService');
const { buildRecipeInsight } = require('./aiRecipeService');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 12;

// Повертає користувача або кидає єдину доменну помилку для recipe-related сервісів.
async function getUserOrThrow(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return user;
}

// Формує узгоджену відповідь списку рецептів для favorites і recommendations.
function buildRecipeListResponse(recipes, page, limit, totalRecipes) {
  return {
    recipes,
    totalPages: Math.ceil(totalRecipes / limit),
    currentPage: page,
    totalRecipes
  };
}

// Повертає повні картки улюблених рецептів у тому ж форматі, що і каталог.
async function getFavoriteRecipesForUser(userId, query = {}) {
  const user = await getUserOrThrow(userId);
  const page = Number(query.page) || DEFAULT_PAGE;
  const limit = Number(query.limit) || DEFAULT_LIMIT;
  const favoriteIds = (user.favorites || []).map((id) => String(id));

  const recipes = await Recipe.find({ _id: { $in: favoriteIds } })
    .sort({ title: 1 })
    .limit(limit)
    .skip((page - 1) * limit);

  return buildRecipeListResponse(recipes, page, limit, favoriteIds.length);
}

// Поетапно збирає пул рекомендацій на основі профілю, але не повертає вже улюблені рецепти.
async function getRecommendedRecipesForUser(userId, query = {}) {
  const user = await getUserOrThrow(userId);
  const page = Number(query.page) || DEFAULT_PAGE;
  const limit = Number(query.limit) || 6;
  const favoriteIds = (user.favorites || []).map((id) => String(id));
  const variants = buildRecipeQueryVariantsFromUser(user);
  const collected = [];
  const seenRecipeIds = new Set();
  const appliedRelaxations = [];

  for (const variant of variants) {
    const variantQuery = { ...variant.query };
    variantQuery._id = { $nin: favoriteIds };

    const recipes = await Recipe.find(variantQuery)
      .sort({ title: 1 })
      .limit(limit * 3);

    for (const recipe of recipes) {
      const recipeId = String(recipe._id);

      if (!seenRecipeIds.has(recipeId)) {
        seenRecipeIds.add(recipeId);
        collected.push(recipe);
      }

      if (collected.length >= limit * page) {
        break;
      }
    }

    if (variant.key !== 'strict' && collected.length > 0) {
      appliedRelaxations.push(variant.label);
    }

    if (collected.length >= limit * page) {
      break;
    }
  }

  const pagedRecipes = collected.slice((page - 1) * limit, page * limit);

  return {
    ...buildRecipeListResponse(pagedRecipes, page, limit, collected.length),
    appliedRelaxations
  };
}

// Генерує окремий recipe insight для сторінки деталей рецепта.
async function getRecipeInsightById(recipeId, language) {
  const recipe = await Recipe.findById(recipeId);

  if (!recipe) {
    throw new Error('Recipe not found');
  }

  return buildRecipeInsight(recipe, language);
}

module.exports = {
  getFavoriteRecipesForUser,
  getRecommendedRecipesForUser,
  getRecipeInsightById
};

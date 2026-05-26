const Recipe = require('../models/Recipe');
const User = require('../models/User');
const WeeklyMenu = require('../models/WeeklyMenu');
const { normalizeWeekStart } = require('./menuDateService');
const { buildWeeklyMenuGrid } = require('./menuPresenter');
const { buildWeeklyMenuExplanation } = require('./aiMenuService');

const MENU_RECIPE_SELECT = 'title imageUrl calories category';
const DEFAULT_RELAXED_MAX_COOKING_TIME = 90;
const SLOT_CATEGORY_PREFERENCES = {
  0: ['Breakfast', 'Snacks'],
  1: ['Lunch', 'Dinner'],
  2: ['Dinner', 'Lunch'],
  3: ['Snacks', 'Dinner', 'Lunch', 'Breakfast'],
  4: ['Snacks', 'Dinner', 'Lunch', 'Breakfast']
};

function normalizeRecipeTitle(title) {
  return String(title || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function getRecipeUniquenessKey(recipe) {
  const normalizedTitle = normalizeRecipeTitle(recipe?.title);
  return normalizedTitle || String(recipe?._id || '');
}

function shuffleRecipes(recipes) {
  const shuffled = [...recipes];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

// Будує суворий MongoDB-фільтр рецептів на основі профілю користувача.
function buildRecipeQueryFromUser(user) {
  const query = {};

  if (user.dietType && user.dietType !== 'balanced') {
    query.dietaryParams = user.dietType;
  }

  if (Array.isArray(user.allergies) && user.allergies.length > 0) {
    query.allergens = { $nin: user.allergies };
  }

  if (user.goal) {
    query.goals = user.goal;
  }

  if (user.maxCookingTime) {
    query.prepTime = { $lte: user.maxCookingTime };
  }

  return query;
}

// Будує етапи fallback-пошуку, де алергени та базова дієта лишаються жорсткими, а goal/час можуть пом'якшуватися.
function buildRecipeQueryVariantsFromUser(user) {
  const strictQuery = buildRecipeQueryFromUser(user);
  const variants = [
    {
      key: 'strict',
      label: 'strict',
      query: strictQuery
    }
  ];

  if (user.goal) {
    const withoutGoalQuery = { ...strictQuery };
    delete withoutGoalQuery.goals;

    variants.push({
      key: 'without-goal',
      label: 'without goal',
      query: withoutGoalQuery
    });
  }

  if (user.maxCookingTime) {
    const relaxedTimeValue = Math.max(Number(user.maxCookingTime) || 0, DEFAULT_RELAXED_MAX_COOKING_TIME);
    const relaxedTimeQuery = { ...strictQuery, prepTime: { $lte: relaxedTimeValue } };

    variants.push({
      key: 'relaxed-time',
      label: `relaxed time <= ${relaxedTimeValue}`,
      query: relaxedTimeQuery
    });

    const relaxedGoalAndTimeQuery = { ...relaxedTimeQuery };
    delete relaxedGoalAndTimeQuery.goals;

    variants.push({
      key: 'without-goal-relaxed-time',
      label: `without goal + relaxed time <= ${relaxedTimeValue}`,
      query: relaxedGoalAndTimeQuery
    });
  }

  return variants;
}

// Дає м'який бонус рецептам, які природніше виглядають у ранніх слотах меню.
function scoreRecipeForSlot(recipe, slotIndex) {
  if (!recipe?.category) return 0;

  const preferredCategories = SLOT_CATEGORY_PREFERENCES[slotIndex] || ['Dinner', 'Lunch'];

  const matchedPreferenceIndex = preferredCategories.findIndex((category) => category === recipe.category);

  if (matchedPreferenceIndex === 0) return 5;
  if (matchedPreferenceIndex === 1) return 4;
  if (matchedPreferenceIndex === 2) return 3;
  if (matchedPreferenceIndex === 3) return 2;

  if (slotIndex > 0 && (recipe.category === 'Lunch' || recipe.category === 'Dinner')) return 2;
  if (slotIndex >= 3 && recipe.category === 'Snacks') return 3;

  return 0;
}

// Підвищує шанс потрапляння улюблених рецептів у згенероване меню.
function scoreFavoriteRecipe(recipe, favoriteIds) {
  if (!recipe?._id) return 0;
  return favoriteIds.has(String(recipe._id)) ? 5 : 0;
}

// Обирає рецепт для клітинки з урахуванням м'яких meal hints та вподобань користувача.
function chooseRecipeForSlot(pool, slotIndex, favoriteIds, recipeUsageCounts = new Map(), allowRepeats = false) {
  if (!pool.length) return null;

  const scoredPool = pool.map((recipe) => {
    const usageCount = recipeUsageCounts.get(getRecipeUniquenessKey(recipe)) || 0;
    const baseScore = scoreRecipeForSlot(recipe, slotIndex) + scoreFavoriteRecipe(recipe, favoriteIds);
    const effectiveScore = allowRepeats ? baseScore - (usageCount * 2) : baseScore;

    return {
      recipe,
      baseScore,
      effectiveScore,
      usageCount
    };
  });

  const topEffectiveScore = Math.max(...scoredPool.map((entry) => entry.effectiveScore));
  const topCandidates = scoredPool.filter((entry) => entry.effectiveScore === topEffectiveScore);
  const lowestUsageCount = Math.min(...topCandidates.map((entry) => entry.usageCount));
  const leastUsedCandidates = topCandidates.filter((entry) => entry.usageCount === lowestUsageCount);
  const chosenIndex = Math.floor(Math.random() * leastUsedCandidates.length);

  return leastUsedCandidates[chosenIndex].recipe;
}

// Об'єднує результати кількох етапів пошуку без дублювання рецептів.
function mergeUniqueRecipes(existingRecipes, nextRecipes) {
  const seenKeys = new Set(existingRecipes.map((recipe) => getRecipeUniquenessKey(recipe)));
  const merged = [...existingRecipes];

  for (const recipe of nextRecipes) {
    const uniquenessKey = getRecipeUniquenessKey(recipe);

    if (!seenKeys.has(uniquenessKey)) {
      seenKeys.add(uniquenessKey);
      merged.push(recipe);
    }
  }

  return merged;
}

// Завантажує рецепти поетапно: спочатку суворий пошук, потім м'якіші варіанти без послаблення алергенів.
async function collectRecipesWithFallback(user, requiredSlots) {
  const variants = buildRecipeQueryVariantsFromUser(user);
  let collectedRecipes = [];
  let strictMatchedCount = 0;
  const appliedRelaxations = [];

  for (const variant of variants) {
    const recipes = await Recipe.find(variant.query).sort({ title: 1 });

    if (variant.key === 'strict') {
      strictMatchedCount = recipes.length;
      collectedRecipes = recipes;
    } else if (recipes.length > collectedRecipes.length) {
      collectedRecipes = mergeUniqueRecipes(collectedRecipes, recipes);
      appliedRelaxations.push(variant.label);
    }

    if (collectedRecipes.length >= requiredSlots) {
      break;
    }
  }

  return {
    recipes: collectedRecipes,
    strictMatchedCount,
    matchedRecipesCount: collectedRecipes.length,
    appliedRelaxations
  };
}

// Генерує набір слотів для тижня в режимі без повторів або з контрольованими повторами.
function buildSlotsFromRecipePool(recipes, mealsPerDay, favoriteIds, allowRepeats) {
  const totalSlots = 7 * mealsPerDay;
  let availablePool = shuffleRecipes(recipes);
  const usedRecipeIds = new Set();
  const usedRecipeKeys = new Set();
  const recipeUsageCounts = new Map();
  const generatedSlots = [];

  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    for (let slotIndex = 0; slotIndex < mealsPerDay; slotIndex += 1) {
      let workingPool = availablePool;

      if (!allowRepeats) {
        workingPool = availablePool.filter((recipe) => {
          const recipeId = String(recipe._id);
          const recipeKey = getRecipeUniquenessKey(recipe);
          return !usedRecipeIds.has(recipeId) && !usedRecipeKeys.has(recipeKey);
        });
      }

      const recipe = chooseRecipeForSlot(workingPool, slotIndex, favoriteIds, recipeUsageCounts, allowRepeats);

      if (!recipe) {
        continue;
      }

      const recipeId = String(recipe._id);
      const recipeKey = getRecipeUniquenessKey(recipe);

      generatedSlots.push({
        slotKey: `${dayIndex}-${slotIndex}`,
        dayIndex,
        slotIndex,
        recipe: recipe._id,
        isCompleted: false
      });

      if (!allowRepeats) {
        usedRecipeIds.add(recipeId);
        usedRecipeKeys.add(recipeKey);
        availablePool = availablePool.filter((item) => getRecipeUniquenessKey(item) !== recipeKey);
      }

      recipeUsageCounts.set(recipeKey, (recipeUsageCounts.get(recipeKey) || 0) + 1);

      if (generatedSlots.length >= totalSlots) {
        return generatedSlots;
      }
    }
  }

  return generatedSlots;
}

// Завантажує користувача для weekly menu та повертає помилку, якщо його не існує.
async function getUserForMenu(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return user;
}

// Повертає документ weekly menu або створює порожній документ для цього тижня.
async function getOrCreateWeeklyMenu(user, startDate) {
  let menu = await WeeklyMenu.findOne({ user: user._id, startDate });

  if (!menu) {
    menu = await WeeklyMenu.create({
      user: user._id,
      startDate,
      configMealsPerDay: user.mealsPerDay,
      slots: []
    });
  }

  return menu;
}

// Гарантує, що при repeatMeals=false один рецепт не повториться двічі в межах тижня.
function assertRepeatMealsRule(user, menu, recipeId, slotKey) {
  if (user.repeatMeals) {
    return;
  }

  const duplicateSlot = menu.slots.find((slot) => slot.slotKey !== slotKey && String(slot.recipe) === String(recipeId));

  if (duplicateSlot) {
    throw new Error('Recipe already exists in this week');
  }
}

// Повертає повну UI-сітку поточного weekly menu, навіть якщо в БД ще немає документа.
async function getCurrentMenuForUser(userId, startDateInput) {
  const user = await getUserForMenu(userId);
  const startDate = normalizeWeekStart(startDateInput);

  const menu = await WeeklyMenu.findOne({ user: userId, startDate })
    .populate({ path: 'slots.recipe', select: MENU_RECIPE_SELECT });

  return {
    menu,
    view: buildWeeklyMenuGrid(menu, menu?.configMealsPerDay || user.mealsPerDay)
  };
}

// Генерує weekly menu з каскадним fallback: strict -> relaxed -> repeats, але ніколи не послаблює алергени.
async function generateMenuForUser(userId, startDateInput) {
  const user = await getUserForMenu(userId);
  const startDate = normalizeWeekStart(startDateInput);
  const mealsPerDay = user.mealsPerDay;
  const totalSlots = 7 * mealsPerDay;
  const favoriteIds = new Set((user.favorites || []).map((id) => String(id)));

  const {
    recipes,
    strictMatchedCount,
    matchedRecipesCount,
    appliedRelaxations
  } = await collectRecipesWithFallback(user, totalSlots);

  let generatedSlots = buildSlotsFromRecipePool(recipes, mealsPerDay, favoriteIds, user.repeatMeals);

  let generationInfo = {
    fallbackApplied: appliedRelaxations.length > 0,
    repeatedRecipesAllowed: user.repeatMeals,
    requiredSlots: totalSlots,
    strictMatchedRecipes: strictMatchedCount,
    matchedRecipes: matchedRecipesCount,
    appliedRelaxations,
    message: appliedRelaxations.length > 0
      ? 'Для генерації меню було розширено м’які фільтри, але алергени та базова дієта лишилися без змін.'
      : null
  };

  // Якщо унікальних рецептів усе одно не вистачає, система явно повідомляє про fallback і дозволяє повтори.
  if (!user.repeatMeals && generatedSlots.length < totalSlots && recipes.length > 0) {
    generatedSlots = buildSlotsFromRecipePool(recipes, mealsPerDay, favoriteIds, true);
    generationInfo = {
      fallbackApplied: true,
      repeatedRecipesAllowed: true,
      requiredSlots: totalSlots,
      strictMatchedRecipes: strictMatchedCount,
      matchedRecipes: matchedRecipesCount,
      appliedRelaxations,
      message: 'Не вдалося заповнити меню без повторів, тому частина рецептів була повторена.'
    };
  }

  const menu = await WeeklyMenu.findOneAndUpdate(
    { user: userId, startDate },
    {
      $set: {
        configMealsPerDay: mealsPerDay,
        isStale: false,
        slots: generatedSlots
      }
    },
    {
      upsert: true,
      returnDocument: 'after',
      runValidators: true,
      setDefaultsOnInsert: true
    }
  ).populate({ path: 'slots.recipe', select: MENU_RECIPE_SELECT });

  return {
    menu,
    view: buildWeeklyMenuGrid(menu, mealsPerDay),
    generationInfo
  };
}

// Додає або замінює рецепт у конкретній клітинці тижневого меню.
async function updateMenuSlotForUser(userId, payload) {
  const user = await getUserForMenu(userId);
  const startDate = normalizeWeekStart(payload.startDate);
  const dayIndex = Number(payload.dayIndex);
  const slotIndex = Number(payload.slotIndex);
  const slotKey = `${dayIndex}-${slotIndex}`;

  const recipe = await Recipe.findById(payload.recipeId);

  if (!recipe) {
    throw new Error('Recipe not found');
  }

  const menu = await getOrCreateWeeklyMenu(user, startDate);
  assertRepeatMealsRule(user, menu, recipe._id, slotKey);

  await WeeklyMenu.updateOne(
    { _id: menu._id },
    { $pull: { slots: { slotKey } } }
  );

  await WeeklyMenu.updateOne(
    { _id: menu._id },
    {
      $set: { configMealsPerDay: user.mealsPerDay },
      $push: {
        slots: {
          slotKey,
          dayIndex,
          slotIndex,
          recipe: recipe._id,
          isCompleted: false
        }
      }
    },
    { runValidators: true }
  );

  const updatedMenu = await WeeklyMenu.findById(menu._id)
    .populate({ path: 'slots.recipe', select: MENU_RECIPE_SELECT });

  return {
    menu: updatedMenu,
    view: buildWeeklyMenuGrid(updatedMenu, updatedMenu.configMealsPerDay)
  };
}

// Очищає конкретну клітинку тижневого меню, не створюючи порожніх слотів у БД.
async function clearMenuSlotForUser(userId, payload) {
  const user = await getUserForMenu(userId);
  const startDate = normalizeWeekStart(payload.startDate);
  const dayIndex = Number(payload.dayIndex);
  const slotIndex = Number(payload.slotIndex);
  const slotKey = `${dayIndex}-${slotIndex}`;

  const menu = await WeeklyMenu.findOne({ user: userId, startDate });

  if (menu) {
    await WeeklyMenu.updateOne(
      { _id: menu._id },
      { $pull: { slots: { slotKey } } }
    );
  }

  const updatedMenu = await WeeklyMenu.findOne({ user: userId, startDate })
    .populate({ path: 'slots.recipe', select: MENU_RECIPE_SELECT });

  return {
    menu: updatedMenu,
    view: buildWeeklyMenuGrid(updatedMenu, updatedMenu?.configMealsPerDay || user.mealsPerDay)
  };
}

// Повертає текстове пояснення для поточного тижневого меню через окремий AI-ready сервіс.
async function explainMenuForUser(userId, startDateInput, language) {
  const { view } = await getCurrentMenuForUser(userId, startDateInput);

  return buildWeeklyMenuExplanation(view, language);
}

module.exports = {
  buildRecipeQueryFromUser,
  buildRecipeQueryVariantsFromUser,
  normalizeRecipeTitle,
  scoreRecipeForSlot,
  scoreFavoriteRecipe,
  chooseRecipeForSlot,
  shuffleRecipes,
  mergeUniqueRecipes,
  buildSlotsFromRecipePool,
  assertRepeatMealsRule,
  getCurrentMenuForUser,
  generateMenuForUser,
  updateMenuSlotForUser,
  clearMenuSlotForUser,
  explainMenuForUser
};

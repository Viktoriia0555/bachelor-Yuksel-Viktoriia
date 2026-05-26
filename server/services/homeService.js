const User = require('../models/User');
const WeeklyMenu = require('../models/WeeklyMenu');
const { normalizeWeekStart } = require('./menuDateService');
const { getRecommendedRecipesForUser } = require('./recipeService');
const { generateConciseEnglishText } = require('./geminiService');

async function getUserOrThrow(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return user;
}

async function getHomeRecommendationsForUser(userId, query = {}) {
  return getRecommendedRecipesForUser(userId, query);
}

function getTodayIndex() {
  const today = new Date();
  const jsDay = today.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

function buildFallbackDailySuggestion(user, menu, language = 'en') {
  const isUkrainian = language === 'uk';
  let suggestion = isUkrainian
    ? 'Підтримуйте збалансоване харчування та пийте достатньо води протягом дня.'
    : 'Keep your meals balanced and stay hydrated throughout the day.';
  let context = 'default';

  if (user.goal === 'gain weight') {
    suggestion = isUkrainian ? 'Додайте сьогодні один додатковий калорійний перекус.' : 'Add one extra calorie-dense snack today.';
    context = 'goal-gain-weight';
  } else if (user.goal === 'lose weight') {
    suggestion = isUkrainian ? 'Сьогодні надавайте перевагу легшим стравам із достатньою кількістю білка.' : 'Prioritize lighter meals with steady protein today.';
    context = 'goal-lose-weight';
  } else if (user.goal === 'eat healthy') {
    suggestion = isUkrainian ? 'Сьогодні збільште споживання білка.' : 'Increase your protein intake today.';
    context = 'goal-eat-healthy';
  }

  const todayIndex = getTodayIndex();
  const todaysSlots = menu?.slots?.filter((slot) => slot.dayIndex === todayIndex && slot.recipe) || [];
  const averageProtein = todaysSlots.length > 0
    ? todaysSlots.reduce((sum, slot) => sum + (slot.recipe?.macros?.protein || 0), 0) / todaysSlots.length
    : 0;

  if (averageProtein > 0 && averageProtein < 20) {
    suggestion = isUkrainian ? 'Сьогодні збільште споживання білка.' : 'Increase your protein intake today.';
    context = 'low-protein-today';
  } else if (user.maxCookingTime <= 30) {
    suggestion = isUkrainian ? 'Сьогодні обирайте прості страви та найшвидші рецепти.' : 'Keep meals simple today and lean on your quickest recipes.';
    context = 'quick-meals';
  }

  return {
    suggestion,
    context,
    basedOnWeeklyMenu: Boolean(menu)
  };
}

function summarizeTodaysMenu(menu) {
  const todayIndex = getTodayIndex();

  return (menu?.slots || [])
    .filter((slot) => slot.dayIndex === todayIndex && slot.recipe)
    .map((slot) => ({
      mealIndex: slot.slotIndex,
      title: slot.recipe.title,
      calories: slot.recipe.calories,
      protein: slot.recipe.macros?.protein || 0,
      dietaryParams: slot.recipe.dietaryParams || [],
      prepTime: slot.recipe.prepTime
    }));
}

function buildDailySuggestionPrompt(user, menu, language = 'en') {
  const profile = JSON.stringify({
    goal: user.goal,
    dietType: user.dietType,
    allergies: user.allergies,
    maxCookingTime: user.maxCookingTime,
    mealsPerDay: user.mealsPerDay
  });
  const todaysMeals = JSON.stringify(summarizeTodaysMenu(menu));

  if (language === 'uk') {
    return `Напиши одну коротку пораду українською мовою щодо харчування на сьогодні. Профіль користувача: ${profile}. Заплановані страви на сьогодні: ${todaysMeals}. Поверни лише саму пораду, без повторення інструкції або вхідних даних.`;
  }

  return `Write one short daily nutrition suggestion for today. User profile: ${profile}. Today's planned meals: ${todaysMeals}. Return only the suggestion, without repeating the instruction or input data.`;
}

async function getDailySuggestionForUser(userId, language = 'en') {
  const user = await getUserOrThrow(userId);
  const currentWeekStart = normalizeWeekStart();
  const menu = await WeeklyMenu.findOne({ user: userId, startDate: currentWeekStart })
    .populate({ path: 'slots.recipe', select: 'title calories macros dietaryParams prepTime' });

  const fallback = buildFallbackDailySuggestion(user, menu, language);
  const text = await generateConciseEnglishText(
    buildDailySuggestionPrompt(user, menu, language),
    language
  );

  if (!text) {
    return fallback;
  }

  return {
    suggestion: text,
    context: 'gemini',
    basedOnWeeklyMenu: Boolean(menu)
  };
}

module.exports = {
  getHomeRecommendationsForUser,
  buildDailySuggestionPrompt,
  getDailySuggestionForUser
};

const { generateConciseEnglishText } = require('./geminiService');

function createFallbackWeeklyMenuExplanation(menuView, language = 'en') {
  const filledSlots = [];

  for (const day of menuView.days) {
    for (const slot of day.slots) {
      if (slot.recipe) {
        filledSlots.push({
          dayName: day.dayName,
          title: slot.recipe.title,
          calories: slot.recipe.calories
        });
      }
    }
  }

  if (filledSlots.length === 0) {
    return {
      explanation: language === 'uk'
        ? 'Тижневе меню поки порожнє, тому змістовний висновок ще неможливо сформувати.'
        : 'The weekly menu is still empty, so no meaningful summary can be generated yet.'
    };
  }

  const totalCalories = filledSlots.reduce((sum, slot) => sum + (slot.calories || 0), 0);
  const averageCalories = Math.round(totalCalories / filledSlots.length);
  const preview = filledSlots
    .slice(0, 4)
    .map((slot) => `${slot.dayName}: ${slot.title}`)
    .join('; ');

  return {
    explanation: language === 'uk'
      ? `У цьому тижневому меню кількість запланованих прийомів їжі: ${filledSlots.length}. Середня калорійність запланованої страви становить близько ${averageCalories} ккал. Приклади страв із плану: ${preview}.`
      : `This weekly menu contains ${filledSlots.length} planned meals. The average calorie level per planned meal is about ${averageCalories} kcal. Example meals from the plan: ${preview}.`
  };
}

function summarizeMenuForPrompt(menuView) {
  return menuView.days.map((day) => ({
    day: day.dayName,
    meals: day.slots
      .filter((slot) => slot.recipe)
      .map((slot) => ({
        meal: slot.mealLabel,
        title: slot.recipe.title,
        calories: slot.recipe.calories
      }))
  }));
}

function buildWeeklyMenuExplanationPrompt(menuView, language = 'en') {
  const menuSummary = JSON.stringify(summarizeMenuForPrompt(menuView));

  if (language === 'uk') {
    return `Проаналізуй це тижневе меню: ${menuSummary}. Дай короткий висновок українською мовою про те, наскільки меню виглядає збалансованим і практичним. Поверни лише висновок, без повторення інструкції або вхідних даних.`;
  }

  return `Analyze this weekly menu: ${menuSummary}. Give a short conclusion about how balanced and practical it looks. Return only the conclusion, without repeating the instruction or input data.`;
}

async function createGeminiWeeklyMenuExplanation(menuView, language = 'en') {
  const text = await generateConciseEnglishText(
    buildWeeklyMenuExplanationPrompt(menuView, language),
    language
  );

  return text ? { explanation: text } : createFallbackWeeklyMenuExplanation(menuView, language);
}

let weeklyMenuExplanationProvider = async (menuView, language) => createGeminiWeeklyMenuExplanation(menuView, language);

async function buildWeeklyMenuExplanation(menuView, language = 'en') {
  if (language === 'en') {
    return weeklyMenuExplanationProvider(menuView);
  }

  return weeklyMenuExplanationProvider(menuView, language);
}

function setWeeklyMenuExplanationProvider(provider) {
  weeklyMenuExplanationProvider = provider;
}

function resetWeeklyMenuExplanationProvider() {
  weeklyMenuExplanationProvider = async (menuView, language) => createGeminiWeeklyMenuExplanation(menuView, language);
}

module.exports = {
  createFallbackWeeklyMenuExplanation,
  buildWeeklyMenuExplanationPrompt,
  buildWeeklyMenuExplanation,
  setWeeklyMenuExplanationProvider,
  resetWeeklyMenuExplanationProvider
};

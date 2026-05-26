const { generateConciseEnglishText } = require('./geminiService');

function createFallbackRecipeInsight(recipe, language = 'en') {
  const insights = [];
  const isUkrainian = language === 'uk';

  if (recipe.macros?.protein >= 25) {
    insights.push(isUkrainian ? 'Ця страва є хорошим джерелом білка на день.' : 'This dish is a strong source of protein for the day.');
  }

  if (recipe.dietaryParams?.includes('gluten-free')) {
    insights.push(isUkrainian ? 'Вона добре підходить для безглютенового раціону.' : 'It fits well into a gluten-free diet.');
  }

  if (recipe.dietaryParams?.includes('high-protein')) {
    insights.push(isUkrainian ? 'Вона особливо доречна для високобілкового плану харчування.' : 'It is especially useful for a high-protein meal plan.');
  }

  if (recipe.prepTime && recipe.prepTime <= 30) {
    insights.push(isUkrainian ? 'Її можна швидко приготувати навіть у завантажений день.' : 'It is quick enough to prepare even on a busy day.');
  }

  if (recipe.goals?.includes('eat healthy')) {
    insights.push(isUkrainian ? 'Вона добре вписується у збалансоване здорове харчування.' : 'It works well as part of a balanced healthy diet.');
  }

  if (insights.length === 0) {
    insights.push(isUkrainian ? 'Цей рецепт допоможе урізноманітнити щоденний план харчування.' : 'This recipe can still be a useful way to add variety to a daily meal plan.');
  }

  return {
    insight: insights.join(' ')
  };
}

function summarizeRecipeForPrompt(recipe) {
  return {
    title: recipe.title,
    category: recipe.category,
    calories: recipe.calories,
    prepTime: recipe.prepTime,
    dietaryParams: recipe.dietaryParams,
    goals: recipe.goals,
    macros: recipe.macros
  };
}

function buildRecipeInsightPrompt(recipe, language = 'en') {
  const recipeSummary = JSON.stringify(summarizeRecipeForPrompt(recipe));

  if (language === 'uk') {
    return `Оціни користь цього рецепта для користувача: ${recipeSummary}. Коротко поясни українською мовою його головну перевагу з погляду поживності або практичності. Поверни лише пояснення, без повторення інструкції або вхідних даних.`;
  }

  return `Assess the value of this recipe for a user: ${recipeSummary}. Briefly explain its strongest benefit from a nutrition or practicality perspective. Return only the explanation, without repeating the instruction or input data.`;
}

async function buildRecipeInsight(recipe, language = 'en') {
  const text = await generateConciseEnglishText(
    buildRecipeInsightPrompt(recipe, language),
    language
  );

  return text ? { insight: text } : createFallbackRecipeInsight(recipe, language);
}

module.exports = {
  createFallbackRecipeInsight,
  buildRecipeInsightPrompt,
  buildRecipeInsight
};

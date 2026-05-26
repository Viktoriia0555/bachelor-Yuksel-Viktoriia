const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Формує компактний об'єкт рецепта для картки в weekly menu.
function buildMenuRecipeCard(recipe) {
  if (!recipe) {
    return null;
  }

  return {
    _id: recipe._id,
    title: recipe.title,
    imageUrl: recipe.imageUrl,
    calories: recipe.calories
  };
}

// Будує повну UI-сітку 7 x mealsPerDay з компактного документа меню.
function buildWeeklyMenuGrid(menuDocument, mealsPerDay) {
  const normalizedMealsPerDay = Number(mealsPerDay) || 3;
  const slotsFromDb = menuDocument?.slots || [];

  const slotMap = new Map(
    slotsFromDb.map((slot) => [slot.slotKey, slot])
  );

  const days = DAY_NAMES.map((dayName, dayIndex) => {
    const slots = Array.from({ length: normalizedMealsPerDay }, (_, slotIndex) => {
      const slotKey = `${dayIndex}-${slotIndex}`;
      const slot = slotMap.get(slotKey);

      return {
        slotKey,
        dayIndex,
        slotIndex,
        recipe: buildMenuRecipeCard(slot?.recipe ?? null),
        isCompleted: slot?.isCompleted ?? false
      };
    });

    return {
      dayName,
      dayIndex,
      slots
    };
  });

  return {
    startDate: menuDocument?.startDate ?? null,
    configMealsPerDay: normalizedMealsPerDay,
    isStale: menuDocument?.isStale ?? false,
    days
  };
}

module.exports = {
  DAY_NAMES,
  buildMenuRecipeCard,
  buildWeeklyMenuGrid
};

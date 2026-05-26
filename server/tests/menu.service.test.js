const {
  buildRecipeQueryFromUser,
  buildRecipeQueryVariantsFromUser,
  normalizeRecipeTitle,
  chooseRecipeForSlot,
  shuffleRecipes,
  buildSlotsFromRecipePool,
  assertRepeatMealsRule
} = require('../services/menuService');
const { buildWeeklyMenuGrid } = require('../services/menuPresenter');

describe('menuService unit logic', () => {
  it('should build a strict query from user profile', () => {
    const query = buildRecipeQueryFromUser({
      dietType: 'vegetarian',
      allergies: ['nuts', 'soy'],
      goal: 'eat healthy',
      maxCookingTime: 45
    });

    expect(query).toEqual({
      dietaryParams: 'vegetarian',
      allergens: { $nin: ['nuts', 'soy'] },
      goals: 'eat healthy',
      prepTime: { $lte: 45 }
    });
  });

  it('should skip balanced diet in strict query and prepare relaxed variants', () => {
    const variants = buildRecipeQueryVariantsFromUser({
      dietType: 'balanced',
      allergies: ['gluten'],
      goal: 'lose weight',
      maxCookingTime: 30
    });

    expect(variants.map((variant) => variant.key)).toEqual([
      'strict',
      'without-goal',
      'relaxed-time',
      'without-goal-relaxed-time'
    ]);

    for (const variant of variants) {
      expect(variant.query.allergens).toEqual({ $nin: ['gluten'] });
      expect(variant.query.dietaryParams).toBeUndefined();
    }

    expect(variants[0].query.goals).toBe('lose weight');
    expect(variants[2].query.prepTime).toEqual({ $lte: 90 });
  });

  it('should prefer favorite recipes when slot category score is tied', () => {
    const pool = [
      { _id: 'recipe-a', title: 'Alpha Lunch', category: 'Lunch' },
      { _id: 'recipe-b', title: 'Beta Lunch', category: 'Lunch' }
    ];

    const chosenRecipe = chooseRecipeForSlot(pool, 1, new Set(['recipe-b']));

    expect(chosenRecipe._id).toBe('recipe-b');
  });

  it('should keep all recipes after shuffling', () => {
    const recipes = [
      { _id: 'r1', title: 'One' },
      { _id: 'r2', title: 'Two' },
      { _id: 'r3', title: 'Three' }
    ];

    const shuffledRecipes = shuffleRecipes(recipes);

    expect(shuffledRecipes).toHaveLength(3);
    expect(new Set(shuffledRecipes.map((recipe) => recipe._id))).toEqual(new Set(['r1', 'r2', 'r3']));
  });

  it('should build slots without repeats when repeats are disabled', () => {
    const recipes = [
      { _id: 'r1', title: 'Breakfast Bowl', category: 'Breakfast' },
      { _id: 'r2', title: 'Lunch Plate', category: 'Lunch' },
      { _id: 'r3', title: 'Dinner Plate', category: 'Dinner' },
      { _id: 'r4', title: 'Snack Box', category: 'Snacks' }
    ];

    const generatedSlots = buildSlotsFromRecipePool(recipes, 2, new Set(), false);

    expect(generatedSlots).toHaveLength(4);
    expect(new Set(generatedSlots.map((slot) => String(slot.recipe))).size).toBe(4);
  });

  it('should allow repeats when repeat fallback is enabled', () => {
    const recipes = [
      { _id: 'r1', title: 'Fast Breakfast', category: 'Breakfast' },
      { _id: 'r2', title: 'Fast Lunch', category: 'Lunch' }
    ];

    const generatedSlots = buildSlotsFromRecipePool(recipes, 2, new Set(), true);

    expect(generatedSlots).toHaveLength(14);
    expect(new Set(generatedSlots.map((slot) => String(slot.recipe))).size).toBeLessThan(14);
  });

  it('should prefer a fresh fallback candidate over repeating the same ideal recipe forever', () => {
    const firstChoice = chooseRecipeForSlot(
      [
        { _id: 'r1', title: 'Breakfast Bowl', category: 'Breakfast' },
        { _id: 'r2', title: 'Snack Cup', category: 'Snacks' }
      ],
      0,
      new Set(),
      new Map([['breakfast bowl', 2]]),
      true
    );

    expect(firstChoice._id).toBe('r2');
  });

  it('should treat duplicate recipe titles as the same choice during unique generation', () => {
    const recipes = [
      { _id: 'r1', title: 'Same Bowl', category: 'Breakfast' },
      { _id: 'r2', title: 'Same Bowl', category: 'Breakfast' },
      { _id: 'r3', title: 'Lunch Plate', category: 'Lunch' }
    ];

    const generatedSlots = buildSlotsFromRecipePool(recipes, 1, new Set(), false);

    expect(generatedSlots).toHaveLength(2);
    expect(new Set(generatedSlots.map((slot) => normalizeRecipeTitle(recipes.find((recipe) => recipe._id === slot.recipe).title))).size).toBe(2);
  });

  it('should block duplicate placement when repeatMeals is disabled', () => {
    expect(() => assertRepeatMealsRule(
      { repeatMeals: false },
      {
        slots: [
          { slotKey: '0-0', recipe: 'recipe-1' },
          { slotKey: '0-1', recipe: 'recipe-2' }
        ]
      },
      'recipe-1',
      '1-0'
    )).toThrow('Recipe already exists in this week');
  });

  it('should build a full weekly grid with compact recipe cards', () => {
    const menuView = buildWeeklyMenuGrid({
      startDate: new Date('2026-04-20T00:00:00.000Z'),
      slots: [
        {
          slotKey: '0-0',
          recipe: {
            _id: 'recipe-1',
            title: 'Compact Recipe',
            imageUrl: 'https://example.com/compact.jpg',
            calories: 320,
            ingredients: ['should not leak']
          }
        }
      ]
    }, 3);

    expect(menuView.days).toHaveLength(7);
    expect(menuView.days[0].slots).toHaveLength(3);
    expect(menuView.days[0].slots[0].recipe).toEqual({
      _id: 'recipe-1',
      title: 'Compact Recipe',
      imageUrl: 'https://example.com/compact.jpg',
      calories: 320
    });
    expect(menuView.days[0].slots[1].recipe).toBeNull();
  });
});

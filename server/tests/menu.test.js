const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const WeeklyMenu = require('../models/WeeklyMenu');

describe('Weekly Menu API', () => {
  let user;
  let token;
  let breakfastRecipe;
  let lunchRecipe;
  let dinnerRecipe;
  let extraRecipe;
  let manualRecipe;

  beforeAll(async () => {
    await WeeklyMenu.deleteMany({});
    await Recipe.deleteMany({ title: /^Menu Test/ });
    await User.deleteOne({ email: 'menu-test@example.com' });

    const passwordHash = await bcrypt.hash('password123', 10);
    user = await User.create({
      name: 'Menu Tester',
      email: 'menu-test@example.com',
      password: passwordHash,
      isOnboarded: true,
      goal: 'gain weight',
      dietType: 'high-protein',
      allergies: ['nuts', 'soy', 'dairy', 'eggs', 'wheat', 'fish', 'gluten'],
      mealsPerDay: 3,
      mealNames: ['Breakfast', 'Lunch', 'Dinner'],
      maxCookingTime: 1,
      repeatMeals: false
    });

    token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    breakfastRecipe = await Recipe.create({
      title: 'Menu Test Breakfast',
      calories: 250,
      imageUrl: 'https://example.com/breakfast.jpg',
      category: 'Breakfast',
      dietaryParams: ['high-protein'],
      allergens: [],
      goals: ['gain weight'],
      prepTime: 1
    });

    lunchRecipe = await Recipe.create({
      title: 'Menu Test Lunch',
      calories: 420,
      imageUrl: 'https://example.com/lunch.jpg',
      category: 'Lunch',
      dietaryParams: ['high-protein'],
      allergens: [],
      goals: ['gain weight'],
      prepTime: 1
    });

    dinnerRecipe = await Recipe.create({
      title: 'Menu Test Dinner',
      calories: 560,
      imageUrl: 'https://example.com/dinner.jpg',
      category: 'Dinner',
      dietaryParams: ['high-protein'],
      allergens: [],
      goals: ['gain weight'],
      prepTime: 1
    });

    extraRecipe = await Recipe.create({
      title: 'Menu Test Extra',
      calories: 310,
      imageUrl: 'https://example.com/extra.jpg',
      category: 'Snacks',
      dietaryParams: ['high-protein'],
      allergens: [],
      goals: ['gain weight'],
      prepTime: 1
    });

    manualRecipe = await Recipe.create({
      title: 'Menu Test Manual',
      calories: 275,
      imageUrl: 'https://example.com/manual.jpg',
      category: 'Lunch',
      dietaryParams: [],
      allergens: [],
      goals: ['maintain weight'],
      prepTime: 20
    });

    user.favorites = [breakfastRecipe._id];
    await user.save();
  });

  it('should return an empty 7xmealsPerDay grid when there is no menu yet', async () => {
    const res = await request(app)
      .get('/api/menu/current')
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body.days).toHaveLength(7);
    expect(res.body.days[0].slots).toHaveLength(3);
    expect(res.body.days[0].slots[0].recipe).toBeNull();
  });

  it('should generate a weekly menu and return compact recipe cards', async () => {
    const res = await request(app)
      .post('/api/menu/generate')
      .set('x-auth-token', token)
      .send({});

    expect(res.statusCode).toBe(200);
    expect(res.body.days).toHaveLength(7);
    expect(res.body).toHaveProperty('generationInfo');
    expect(typeof res.body.generationInfo.fallbackApplied).toBe('boolean');
    expect(typeof res.body.generationInfo.repeatedRecipesAllowed).toBe('boolean');

    if (res.body.generationInfo.message !== null) {
      expect(typeof res.body.generationInfo.message).toBe('string');
    }

    const firstFilledSlot = res.body.days
      .flatMap((day) => day.slots)
      .find((slot) => slot.recipe !== null);

    expect(firstFilledSlot).toBeDefined();
    expect(firstFilledSlot.recipe).toHaveProperty('_id');
    expect(firstFilledSlot.recipe).toHaveProperty('title');
    expect(firstFilledSlot.recipe).toHaveProperty('imageUrl');
    expect(firstFilledSlot.recipe).toHaveProperty('calories');
    expect(firstFilledSlot.recipe).not.toHaveProperty('ingredients');
  });

  it('should update a slot manually', async () => {
    const res = await request(app)
      .put('/api/menu/update-slot')
      .set('x-auth-token', token)
      .send({
        dayIndex: 0,
        slotIndex: 0,
        recipeId: manualRecipe._id.toString()
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.days[0].slots[0].recipe.title).toBe('Menu Test Manual');
  });

  it('should block duplicate recipe placement when repeatMeals is false', async () => {
    await request(app)
      .put('/api/menu/update-slot')
      .set('x-auth-token', token)
      .send({
        dayIndex: 0,
        slotIndex: 1,
        recipeId: manualRecipe._id.toString()
      });

    const res = await request(app)
      .put('/api/menu/update-slot')
      .set('x-auth-token', token)
      .send({
        dayIndex: 1,
        slotIndex: 0,
        recipeId: manualRecipe._id.toString()
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Recipe already exists in this week');
  });

  it('should clear a slot', async () => {
    const res = await request(app)
      .delete('/api/menu/clear-slot')
      .set('x-auth-token', token)
      .send({
        dayIndex: 0,
        slotIndex: 0
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.days[0].slots[0].recipe).toBeNull();
  });

  it('should return a text explanation for the current weekly menu', async () => {
    const res = await request(app)
      .post('/api/menu/explain')
      .set('x-auth-token', token)
      .send({});

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('explanation');
    expect(typeof res.body.explanation).toBe('string');
  });

  it('should exclude already used recipes from catalog search', async () => {
    const res = await request(app)
      .get(`/api/recipes?excludeIds=${lunchRecipe._id.toString()}&search=Menu Test`)
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    const returnedIds = res.body.recipes.map((recipe) => recipe._id.toString());
    expect(returnedIds).not.toContain(lunchRecipe._id.toString());
  });

  afterAll(async () => {
    await WeeklyMenu.deleteMany({});
    await Recipe.deleteMany({ title: /^Menu Test/ });
    await User.deleteOne({ email: 'menu-test@example.com' });
    await mongoose.connection.close();
  });
});

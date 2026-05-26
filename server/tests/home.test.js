const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const WeeklyMenu = require('../models/WeeklyMenu');
const { normalizeWeekStart } = require('../services/menuDateService');

describe('Home API', () => {
  let token;
  let user;
  let favoriteRecipe;
  let recommendedRecipe;

  beforeAll(async () => {
    await WeeklyMenu.deleteMany({});
    await Recipe.deleteMany({ title: /^Home Test/ });
    await User.deleteOne({ email: 'home-flow@test.com' });

    const passwordHash = await bcrypt.hash('password123', 10);
    user = await User.create({
      name: 'Home User',
      email: 'home-flow@test.com',
      password: passwordHash,
      isOnboarded: true,
      goal: 'eat healthy',
      dietType: 'vegetarian',
      allergies: ['nuts'],
      mealsPerDay: 3,
      mealNames: ['Breakfast', 'Lunch', 'Dinner'],
      maxCookingTime: 30,
      repeatMeals: false
    });

    token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    favoriteRecipe = await Recipe.create({
      title: 'Home Test Favorite Bowl',
      description: 'Favorite recipe',
      ingredients: ['oats', 'berries'],
      instructions: ['Mix'],
      calories: 280,
      macros: { protein: 12, fat: 6, carbs: 38 },
      servings: 1,
      category: 'Breakfast',
      difficulty: 'Easy',
      dietaryParams: ['vegetarian'],
      allergens: [],
      goals: ['eat healthy'],
      prepTime: 10,
      imageUrl: 'https://example.com/favorite-home.jpg'
    });

    recommendedRecipe = await Recipe.create({
      title: 'Home Test Recommended Plate',
      description: 'Recommended recipe',
      ingredients: ['lentils', 'greens'],
      instructions: ['Cook'],
      calories: 430,
      macros: { protein: 28, fat: 10, carbs: 42 },
      servings: 2,
      category: 'Lunch',
      difficulty: 'Easy',
      dietaryParams: ['vegetarian'],
      allergens: [],
      goals: ['eat healthy'],
      prepTime: 20,
      imageUrl: 'https://example.com/recommended-home.jpg'
    });

    user.favorites = [favoriteRecipe._id];
    await user.save();

    await WeeklyMenu.create({
      user: user._id,
      startDate: normalizeWeekStart(),
      configMealsPerDay: 3,
      isStale: false,
      slots: [
        {
          slotKey: '0-0',
          dayIndex: 0,
          slotIndex: 0,
          recipe: recommendedRecipe._id,
          isCompleted: false
        }
      ]
    });
  });

  it('should return recommendations without favorite recipes', async () => {
    const res = await request(app)
      .get('/api/home/recommendations')
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    const returnedIds = res.body.recipes.map((recipe) => recipe._id.toString());
    expect(returnedIds).toContain(recommendedRecipe._id.toString());
    expect(returnedIds).not.toContain(favoriteRecipe._id.toString());
  });

  it('should return a daily suggestion payload for the home page', async () => {
    const res = await request(app)
      .get('/api/home/daily-suggestion')
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('suggestion');
    expect(typeof res.body.suggestion).toBe('string');
    expect(res.body).toHaveProperty('basedOnWeeklyMenu');
  });

  it('should return a Ukrainian daily suggestion when Ukrainian is requested', async () => {
    const res = await request(app)
      .get('/api/home/daily-suggestion')
      .set('x-auth-token', token)
      .set('x-language', 'uk');

    expect(res.statusCode).toBe(200);
    expect(res.body.suggestion).toMatch(/[А-Яа-яІіЇїЄє]/);
  });

  afterAll(async () => {
    await WeeklyMenu.deleteMany({});
    await Recipe.deleteMany({ title: /^Home Test/ });
    await User.deleteOne({ email: 'home-flow@test.com' });
    await mongoose.connection.close();
  });
});

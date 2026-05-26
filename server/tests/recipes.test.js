const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');
const Recipe = require('../models/Recipe');

describe('Recipes API', () => {
  let token;
  let user;
  let recipeA;
  let recipeB;
  let recipeC;

  beforeAll(async () => {
    await Recipe.deleteMany({ title: /^Recipes Test/ });
    await User.deleteOne({ email: 'recipes-flow@test.com' });

    const passwordHash = await bcrypt.hash('password123', 10);
    user = await User.create({
      name: 'Recipes Flow User',
      email: 'recipes-flow@test.com',
      password: passwordHash
    });

    token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    recipeA = await Recipe.create({
      title: 'Recipes Test Salad',
      description: 'Fresh salad',
      ingredients: ['lettuce', 'tomato'],
      instructions: ['Mix ingredients'],
      calories: 180,
      category: 'Lunch',
      difficulty: 'Easy',
      dietaryParams: ['vegetarian'],
      allergens: [],
      goals: ['eat healthy'],
      prepTime: 10,
      imageUrl: 'https://example.com/salad.jpg'
    });

    recipeB = await Recipe.create({
      title: 'Recipes Test Snack Bar',
      description: 'Quick snack',
      ingredients: ['oats', 'banana'],
      instructions: ['Combine ingredients'],
      calories: 220,
      category: 'Snacks',
      difficulty: 'Easy',
      dietaryParams: ['vegan'],
      allergens: ['gluten'],
      goals: ['lose weight'],
      prepTime: 5,
      imageUrl: 'https://example.com/snack.jpg'
    });

    recipeC = await Recipe.create({
      title: 'Recipes Test Pasta',
      description: 'Comfort meal',
      ingredients: ['pasta', 'cheese'],
      instructions: ['Cook pasta'],
      calories: 530,
      category: 'Dinner',
      difficulty: 'Medium',
      dietaryParams: ['balanced'],
      allergens: ['dairy'],
      goals: ['gain weight'],
      prepTime: 25,
      imageUrl: 'https://example.com/pasta.jpg'
    });
  });

  it('should return paginated recipes with search filter', async () => {
    const res = await request(app)
      .get('/api/recipes?search=Recipes Test&page=1&limit=2');

    expect(res.statusCode).toBe(200);
    expect(res.body.recipes.length).toBeLessThanOrEqual(2);
    expect(res.body.totalRecipes).toBeGreaterThanOrEqual(3);
  });

  it('should filter recipes by diet, goals and excluded allergens', async () => {
    const res = await request(app)
      .get('/api/recipes?diet=vegetarian&goals=eat healthy&allergens=dairy');

    expect(res.statusCode).toBe(200);
    const returnedIds = res.body.recipes.map((recipe) => recipe._id.toString());
    expect(returnedIds).toContain(recipeA._id.toString());
    expect(returnedIds).not.toContain(recipeC._id.toString());
  });

  it('should exclude recipe ids from recipe search', async () => {
    const res = await request(app)
      .get(`/api/recipes?search=Recipes Test&excludeIds=${recipeA._id.toString()},${recipeB._id.toString()}`);

    expect(res.statusCode).toBe(200);
    const returnedIds = res.body.recipes.map((recipe) => recipe._id.toString());
    expect(returnedIds).not.toContain(recipeA._id.toString());
    expect(returnedIds).not.toContain(recipeB._id.toString());
  });

  it('should return recipe details by id', async () => {
    const res = await request(app)
      .get(`/api/recipes/${recipeA._id.toString()}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.title).toBe('Recipes Test Salad');
  });

  it('should return 404 for an unknown recipe id', async () => {
    const res = await request(app)
      .get(`/api/recipes/${new mongoose.Types.ObjectId().toString()}`);

    expect(res.statusCode).toBe(404);
  });

  it('should add a recipe to favorites', async () => {
    const res = await request(app)
      .post(`/api/recipes/${recipeA._id.toString()}/favorite`)
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body.isFavorite).toBe(true);
    expect(res.body.favorites.map(String)).toContain(recipeA._id.toString());
  });

  it('should return favorite recipes as full recipe cards', async () => {
    const res = await request(app)
      .get('/api/favorites')
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body.recipes).toHaveLength(1);
    expect(res.body.recipes[0].title).toBe('Recipes Test Salad');
  });

  it('should return a separate recipe insight response', async () => {
    const res = await request(app)
      .get(`/api/recipes/${recipeA._id.toString()}/insight`)
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('insight');
    expect(typeof res.body.insight).toBe('string');
  });

  it('should remove a recipe from favorites when called again', async () => {
    const res = await request(app)
      .post(`/api/recipes/${recipeA._id.toString()}/favorite`)
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body.isFavorite).toBe(false);
    expect(res.body.favorites.map(String)).not.toContain(recipeA._id.toString());
  });

  it('should reject favorite toggle without auth token', async () => {
    const res = await request(app)
      .post(`/api/recipes/${recipeA._id.toString()}/favorite`);

    expect(res.statusCode).toBe(401);
  });

  afterAll(async () => {
    await Recipe.deleteMany({ title: /^Recipes Test/ });
    await User.deleteOne({ email: 'recipes-flow@test.com' });
    await mongoose.connection.close();
  });
});

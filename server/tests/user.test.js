const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');
const WeeklyMenu = require('../models/WeeklyMenu');
const { normalizeWeekStart } = require('../services/menuDateService');

describe('User profile and onboarding API', () => {
  const testUser = {
    name: 'Onboarding User',
    email: 'onboarding-flow@test.com',
    password: 'password123'
  };

  const duplicateUser = {
    name: 'Existing User',
    email: 'existing-profile@test.com',
    password: 'password123'
  };

  let token;
  let userId;

  beforeAll(async () => {
    await WeeklyMenu.deleteMany({});
    await User.deleteOne({ email: testUser.email });
    await User.deleteOne({ email: duplicateUser.email });

    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    token = registerRes.body.token;

    const createdUser = await User.findOne({ email: testUser.email });
    userId = createdUser._id;

    await request(app)
      .post('/api/auth/register')
      .send(duplicateUser);
  });

  it('should reject onboarding for a new user without required fields', async () => {
    const res = await request(app)
      .put('/api/user/onboarding')
      .set('x-auth-token', token)
      .send({
        dietType: 'vegan'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain('необхідно заповнити всі обов');
  });

  it('should complete onboarding successfully', async () => {
    const onboardingData = {
      goal: 'lose weight',
      dietType: 'vegan',
      allergies: ['nuts'],
      mealsPerDay: 3,
      mealNames: ['Breakfast', 'Lunch', 'Dinner'],
      maxCookingTime: 30,
      repeatMeals: false
    };

    const res = await request(app)
      .put('/api/user/onboarding')
      .set('x-auth-token', token)
      .send(onboardingData);

    expect(res.statusCode).toBe(200);
    expect(res.body.user.isOnboarded).toBe(true);
    expect(res.body.user.dietType).toBe('vegan');
    expect(res.body.weeklyMenuInvalidated).toBe(true);
  });

  it('should return profile data for the authenticated user', async () => {
    const res = await request(app)
      .get('/api/user/profile')
      .set('x-auth-token', token);

    expect(res.statusCode).toBe(200);
    expect(res.body.email).toBe(testUser.email);
    expect(res.body.dietType).toBe('vegan');
    expect(res.body.mealsPerDay).toBe(3);
  });

  it('should update name and email in update-auth', async () => {
    const res = await request(app)
      .patch('/api/user/update-auth')
      .set('x-auth-token', token)
      .send({
        name: 'Updated Profile Name',
        email: 'updated-profile@test.com'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.user.name).toBe('Updated Profile Name');
    expect(res.body.user.email).toBe('updated-profile@test.com');

    testUser.email = 'updated-profile@test.com';
  });

  it('should reject duplicate email during update-auth', async () => {
    const res = await request(app)
      .patch('/api/user/update-auth')
      .set('x-auth-token', token)
      .send({
        email: duplicateUser.email
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('User with such email already exists');
  });

  it('should reject password update with wrong current password', async () => {
    const res = await request(app)
      .patch('/api/user/update-auth')
      .set('x-auth-token', token)
      .send({
        currentPassword: 'wrong-password',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Current password is incorrect');
  });

  it('should update password in update-auth and allow new login', async () => {
    const res = await request(app)
      .patch('/api/user/update-auth')
      .set('x-auth-token', token)
      .send({
        currentPassword: testUser.password,
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123'
      });

    expect(res.statusCode).toBe(200);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: 'newpassword123'
      });

    expect(loginRes.statusCode).toBe(200);
    token = loginRes.body.token;
    testUser.password = 'newpassword123';
  });

  it('should reject invalid diet type in preferences update', async () => {
    const res = await request(app)
      .patch('/api/user/preferences')
      .set('x-auth-token', token)
      .send({ dietType: 'meat-only' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('should reject mismatched mealNames length in preferences update', async () => {
    const res = await request(app)
      .patch('/api/user/preferences')
      .set('x-auth-token', token)
      .send({
        mealsPerDay: 4,
        mealNames: ['Breakfast', 'Lunch']
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('should mark the current weekly menu as stale after critical preferences change', async () => {
    await WeeklyMenu.create({
      user: userId,
      startDate: normalizeWeekStart(),
      configMealsPerDay: 3,
      isStale: false,
      slots: []
    });

    const res = await request(app)
      .patch('/api/user/preferences')
      .set('x-auth-token', token)
      .send({
        dietType: 'vegetarian',
        allergies: ['nuts', 'soy'],
        maxCookingTime: 45
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.weeklyMenuInvalidated).toBe(true);
    expect(res.body.user.dietType).toBe('vegetarian');

    const weeklyMenu = await WeeklyMenu.findOne({ user: userId, startDate: normalizeWeekStart() });
    expect(weeklyMenu.isStale).toBe(true);
  });

  it('should allow partial preferences update without invalidating menu for non-critical fields', async () => {
    await WeeklyMenu.findOneAndUpdate(
      { user: userId, startDate: normalizeWeekStart() },
      { $set: { isStale: false } }
    );

    const res = await request(app)
      .patch('/api/user/preferences')
      .set('x-auth-token', token)
      .send({
        repeatMeals: true,
        mealNames: ['Breakfast', 'Lunch', 'Dinner']
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.weeklyMenuInvalidated).toBe(false);

    const weeklyMenu = await WeeklyMenu.findOne({ user: userId, startDate: normalizeWeekStart() });
    expect(weeklyMenu.isStale).toBe(false);
  });

  it('should reject profile endpoints without auth token', async () => {
    const profileRes = await request(app).get('/api/user/profile');
    const authRes = await request(app).patch('/api/user/update-auth').send({ name: 'No Auth' });
    const preferencesRes = await request(app).patch('/api/user/preferences').send({ goal: 'eat healthy' });

    expect(profileRes.statusCode).toBe(401);
    expect(authRes.statusCode).toBe(401);
    expect(preferencesRes.statusCode).toBe(401);
  });

  afterAll(async () => {
    await WeeklyMenu.deleteMany({});
    await User.deleteOne({ email: testUser.email });
    await User.deleteOne({ email: duplicateUser.email });
    await mongoose.connection.close();
  });
});

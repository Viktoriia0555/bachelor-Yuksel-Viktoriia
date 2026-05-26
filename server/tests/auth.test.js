const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const app = require('../index');
const User = require('../models/User');

describe('Auth API', () => {
  const registeredUser = {
    name: 'Auth Test User',
    email: 'auth-flow@test.com',
    password: 'password123'
  };

  const resetUserEmail = 'auth-reset@test.com';

  beforeAll(async () => {
    await User.deleteOne({ email: registeredUser.email });
    await User.deleteOne({ email: resetUserEmail });

    const passwordHash = await bcrypt.hash('password123', 10);
    await User.create({
      name: 'Reset User',
      email: resetUserEmail,
      password: passwordHash
    });
  });

  it('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(registeredUser);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.isOnboarded).toBe(false);
  });

  it('should reject duplicate email during registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(registeredUser);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('User with such email already exists');
  });

  it('should reject invalid registration payload', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: '',
        email: 'bad-email',
        password: '123'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('should login successfully and return user data', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: registeredUser.email,
        password: registeredUser.password
      });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(registeredUser.email);
  });

  it('should reject login with incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: registeredUser.email,
        password: 'wrong-password'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Incorrect login details');
  });

  it('should allow forgot-password for an existing account', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: resetUserEmail });

    expect(res.statusCode).toBe(200);
    expect(res.body.allowReset).toBe(true);
  });

  it('should reject forgot-password for an unknown account', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'missing-user@test.com' });

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe('User with this email was not found');
  });

  it('should reset password successfully', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: resetUserEmail,
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('Password updated successfully');

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: resetUserEmail,
        password: 'newpassword123'
      });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body).toHaveProperty('token');
  });

  it('should reject reset-password when confirmation does not match', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: resetUserEmail,
        newPassword: 'anotherpass123',
        confirmPassword: 'mismatch123'
      });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('should return the current user for a valid token', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: registeredUser.email,
        password: registeredUser.password
      });

    const res = await request(app)
      .get('/api/auth/me')
      .set('x-auth-token', loginRes.body.token);

    expect(res.statusCode).toBe(200);
    expect(res.body.email).toBe(registeredUser.email);
    expect(res.body).not.toHaveProperty('password');
  });

  it('should reject /me without auth token', async () => {
    const res = await request(app)
      .get('/api/auth/me');

    expect(res.statusCode).toBe(401);
  });

  afterAll(async () => {
    await User.deleteOne({ email: registeredUser.email });
    await User.deleteOne({ email: resetUserEmail });
    await mongoose.connection.close();
  });
});

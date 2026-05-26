const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  registerValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  validate
} = require('../middleware/validator');
const authMiddleware = require('../middleware/authMiddleware');

// @route   POST api/auth/register
// @desc    Реєстрація нового користувача
// ТУТ МИ ОБ'ЄДНУЄМО ВАЛІДАЦІЮ І ЛОГІКУ В ОДИН МАРШРУТ
router.post('/register', registerValidation, validate, async (req, res) => {
  console.log("--> A registration request has been received:", req.body);
  const { name, email, password } = req.body;

  try {
    // 1. Перевірка чи існує користувач
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User with such email already exists' });
    }

    // 2. Створення екземпляру користувача
    user = new User({
      name,
      email,
      password
    });

    // 3. Хешування
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    // 4. Збереження до БД
    await user.save();

    // 5. Створення JWT токена
    const payload = { userId: user.id };
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (err, token) => {
        if (err) throw err;
        res.json({ token, isOnboarded: user.isOnboarded });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/login
// @desc    Вхід користувача
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Incorrect login details' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Incorrect login details' });
    }

    const payload = { userId: user.id };
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '7d' },
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          isOnboarded: user.isOnboarded,
          user: { id: user.id, name: user.name, email: user.email }
        });
      }
    );
  } catch (err) {
    res.status(500).send('Server error');
  }
});

// Checks whether the provided email exists and allows the client to continue the reset flow.
router.post('/forgot-password', forgotPasswordValidation, validate, async (req, res) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User with this email was not found' });
    }

    res.json({
      message: 'Password reset is allowed for this account',
      allowReset: true
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Updates the stored password after the simplified forgot-password confirmation step.
router.post('/reset-password', resetPasswordValidation, validate, async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User with this email was not found' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/auth/me
// @desc    Отримати дані поточного користувача
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).send('Server error');
  }
});

module.exports = router;

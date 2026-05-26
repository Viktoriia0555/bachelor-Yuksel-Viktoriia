const userService = require('../services/userService');

// Повертає повний профіль користувача для сторінки налаштувань.
async function getProfile(req, res) {
  try {
    const profile = await userService.getProfileForUser(req.user);
    res.json(profile);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server Error');
  }
}

// Приймає зміни auth-частини профілю та делегує бізнес-логіку service шару.
async function updateAuth(req, res) {
  try {
    const profile = await userService.updateAuthForUser(req.user, req.body);
    res.json({
      message: 'Profile updated successfully',
      user: profile
    });
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    if (err.message === 'User with such email already exists' || err.message === 'Current password is incorrect') {
      return res.status(400).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server Error');
  }
}

// Приймає окреме оновлення food preferences і повертає ознаку застарілого меню.
async function updatePreferences(req, res) {
  try {
    const result = await userService.updatePreferencesForUser(req.user, req.body);
    res.json({
      message: 'Preferences updated successfully',
      user: result.profile,
      weeklyMenuInvalidated: result.weeklyMenuInvalidated
    });
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server Error');
  }
}

// Обробляє первинний онбординг зі строгішими вимогами до обов'язкових полів.
async function completeOnboarding(req, res) {
  try {
    const result = await userService.completeOnboardingForUser(req.user, req.body);
    res.json({
      message: 'Profile updated successfully',
      user: result.profile,
      weeklyMenuInvalidated: result.weeklyMenuInvalidated
    });
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    if (err.message === "Для завершення реєстрації необхідно заповнити всі обов'язкові поля.") {
      return res.status(400).json({ message: err.message });
    }

    console.error(err.message);
    return res.status(500).send('Server Error');
  }
}

module.exports = {
  getProfile,
  updateAuth,
  updatePreferences,
  completeOnboarding
};

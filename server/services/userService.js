const bcrypt = require('bcryptjs');
const User = require('../models/User');
const WeeklyMenu = require('../models/WeeklyMenu');
const { normalizeWeekStart } = require('./menuDateService');

// Формує безпечний payload профілю без пароля для profile screen.
function buildProfileResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    isOnboarded: user.isOnboarded,
    goal: user.goal,
    dietType: user.dietType,
    allergies: user.allergies,
    mealsPerDay: user.mealsPerDay,
    mealNames: user.mealNames,
    maxCookingTime: user.maxCookingTime,
    repeatMeals: user.repeatMeals
  };
}

// Порівнює масиви як множини, щоб перестановка алергенів не робила меню застарілим без причини.
function areStringArraysEqual(left = [], right = []) {
  if (left.length !== right.length) {
    return false;
  }

  const normalizedLeft = [...left].map(String).sort();
  const normalizedRight = [...right].map(String).sort();

  return normalizedLeft.every((value, index) => value === normalizedRight[index]);
}

// Визначає, чи змінилися критичні food-preferences, від яких залежить релевантність weekly menu.
function shouldMarkWeeklyMenuStale(user, payload) {
  if (payload.dietType !== undefined && payload.dietType !== user.dietType) {
    return true;
  }

  if (payload.goal !== undefined && payload.goal !== user.goal) {
    return true;
  }

  if (payload.maxCookingTime !== undefined && Number(payload.maxCookingTime) !== Number(user.maxCookingTime)) {
    return true;
  }

  if (payload.mealsPerDay !== undefined && Number(payload.mealsPerDay) !== Number(user.mealsPerDay)) {
    return true;
  }

  if (payload.allergies !== undefined && !areStringArraysEqual(payload.allergies, user.allergies)) {
    return true;
  }

  return false;
}

// Позначає меню поточного тижня застарілим, щоб фронтенд міг запропонувати регенерацію.
async function markCurrentWeeklyMenuStale(userId) {
  const currentWeekStart = normalizeWeekStart();

  await WeeklyMenu.findOneAndUpdate(
    { user: userId, startDate: currentWeekStart },
    { $set: { isStale: true } }
  );
}

// Повертає користувача або кидає єдину доменну помилку для controller шару.
async function getUserOrThrow(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error('User not found');
  }

  return user;
}

// Повертає дані профілю для заповнення profile page.
async function getProfileForUser(userId) {
  const user = await getUserOrThrow(userId);
  return buildProfileResponse(user);
}

// Оновлює auth-частину профілю, включно зі зміною email і пароля.
async function updateAuthForUser(userId, payload) {
  const user = await getUserOrThrow(userId);

  if (payload.email && payload.email !== user.email) {
    const existingUser = await User.findOne({ email: payload.email });

    if (existingUser && String(existingUser._id) !== String(user._id)) {
      throw new Error('User with such email already exists');
    }

    user.email = payload.email;
  }

  if (payload.name) {
    user.name = payload.name;
  }

  if (payload.newPassword) {
    const hasCurrentPassword = await bcrypt.compare(payload.currentPassword, user.password);

    if (!hasCurrentPassword) {
      throw new Error('Current password is incorrect');
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(payload.newPassword, salt);
  }

  await user.save();

  return buildProfileResponse(user);
}

// Оновлює food preferences окремо від онбордингу та позначає меню застарілим при критичних змінах.
async function updatePreferencesForUser(userId, payload) {
  const user = await getUserOrThrow(userId);
  const shouldMarkStale = shouldMarkWeeklyMenuStale(user, payload);

  if (payload.goal !== undefined) user.goal = payload.goal;
  if (payload.dietType !== undefined) user.dietType = payload.dietType;
  if (payload.allergies !== undefined) user.allergies = payload.allergies;
  if (payload.mealsPerDay !== undefined) user.mealsPerDay = payload.mealsPerDay;
  if (payload.mealNames !== undefined) user.mealNames = payload.mealNames;
  if (payload.maxCookingTime !== undefined) user.maxCookingTime = payload.maxCookingTime;
  if (payload.repeatMeals !== undefined) user.repeatMeals = payload.repeatMeals;

  user.isOnboarded = true;
  await user.save();

  if (shouldMarkStale) {
    await markCurrentWeeklyMenuStale(user._id);
  }

  return {
    profile: buildProfileResponse(user),
    weeklyMenuInvalidated: shouldMarkStale
  };
}

// Окремо завершує первинний онбординг і вимагає ключові поля лише для нового користувача.
async function completeOnboardingForUser(userId, payload) {
  const user = await getUserOrThrow(userId);

  if (!user.isOnboarded) {
    if (!payload.goal || !payload.dietType || !payload.mealsPerDay || !payload.mealNames) {
      throw new Error("Для завершення реєстрації необхідно заповнити всі обов'язкові поля.");
    }
  }

  return updatePreferencesForUser(userId, payload);
}

module.exports = {
  buildProfileResponse,
  areStringArraysEqual,
  shouldMarkWeeklyMenuStale,
  getProfileForUser,
  updateAuthForUser,
  updatePreferencesForUser,
  completeOnboardingForUser
};

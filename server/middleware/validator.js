const { body, validationResult } = require('express-validator');

const registerValidation = [
  body('name', 'Name required').not().isEmpty().trim(),
  body('email', 'Please enter a valid email address').isEmail().normalizeEmail(),
  body('password', 'The password must be at least 6 characters long').isLength({ min: 6 }),
];

// Валідовує email для спрощеного сценарію forgot password.
const forgotPasswordValidation = [
  body('email', 'Please enter a valid email address').isEmail().normalizeEmail(),
];

// Валідовує дані для встановлення нового пароля.
const resetPasswordValidation = [
  body('email', 'Please enter a valid email address').isEmail().normalizeEmail(),
  body('newPassword', 'The new password must be at least 6 characters long').isLength({ min: 6 }),
  body('confirmPassword', 'Password confirmation is required').not().isEmpty(),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error('Passwords do not match');
    }
    return true;
  }),
];

const onboardingValidation = [
  body('goal', 'Оберіть ціль із списку')
    .optional()
    .isIn(['lose weight', 'gain weight', 'eat healthy', 'maintain weight']),

  body('dietType', 'Оберіть тип дієти')
    .optional()
    .isIn(['balanced', 'vegan', 'vegetarian', 'pescatarian', 'gluten-free', 'dairy-free', 'high-protein', 'low-carb']),

  body('allergies')
    .optional()
    .isArray()
    .withMessage('Алергії мають бути масивом'),

  body('allergies.*')
    .optional()
    .isIn(['nuts', 'soy', 'dairy', 'eggs', 'wheat', 'fish', 'gluten'])
    .withMessage('Некоректна назва алергії'),

  body('mealsPerDay', 'Кількість прийомів їжі має бути від 2 до 5')
    .optional()
    .isInt({ min: 2, max: 5 }),

  body('mealNames')
    .optional()
    .isArray()
    .withMessage('Назви прийомів їжі мають бути масивом')
    .custom((value, { req }) => {
      // Перевіряє відповідність кількості назв кількості прийомів їжі.
      if (value && req.body.mealsPerDay) {
        if (value.length !== parseInt(req.body.mealsPerDay, 10)) {
          throw new Error('Кількість назв має збігатися з кількістю прийомів їжі');
        }
      }
      return true;
    }),

  body('repeatMeals').optional().isBoolean(),

  body('maxCookingTime')
    .optional()
    .isInt({ min: 1, max: 480 }),
];

// Валідує оновлення auth-частини профілю без змішування з food preferences.
const updateAuthValidation = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name required'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),
  body('currentPassword')
    .optional()
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .optional()
    .isLength({ min: 6 })
    .withMessage('The new password must be at least 6 characters long'),
  body('confirmPassword')
    .optional()
    .notEmpty()
    .withMessage('Password confirmation is required'),
  body().custom((value) => {
    if (value.newPassword) {
      if (!value.currentPassword) {
        throw new Error('Current password is required');
      }

      if (!value.confirmPassword) {
        throw new Error('Password confirmation is required');
      }

      if (value.newPassword !== value.confirmPassword) {
        throw new Error('Passwords do not match');
      }
    }

    return true;
  })
];

// Валідує редагування food preferences на сторінці профілю без вимоги повного онбординг payload.
const updatePreferencesValidation = [
  ...onboardingValidation
];

// Валідовує дату тижня для запитів weekly menu.
const generateMenuValidation = [
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Дата тижня має бути у форматі ISO 8601'),
];

// Валідовує координати клітинки та рецепт для ручного оновлення weekly menu.
const updateMenuSlotValidation = [
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Дата тижня має бути у форматі ISO 8601'),
  body('dayIndex')
    .isInt({ min: 0, max: 6 })
    .withMessage('dayIndex має бути числом від 0 до 6'),
  body('slotIndex')
    .isInt({ min: 0, max: 4 })
    .withMessage('slotIndex має бути числом від 0 до 4'),
  body('recipeId')
    .isMongoId()
    .withMessage('recipeId має бути валідним MongoDB id'),
];

// Валідовує координати клітинки для очищення одного слота в weekly menu.
const clearMenuSlotValidation = [
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Дата тижня має бути у форматі ISO 8601'),
  body('dayIndex')
    .isInt({ min: 0, max: 6 })
    .withMessage('dayIndex має бути числом від 0 до 6'),
  body('slotIndex')
    .isInt({ min: 0, max: 4 })
    .withMessage('slotIndex має бути числом від 0 до 4'),
];

// Валідовує вхідні дані для текстового пояснення тижневого меню.
const explainMenuValidation = [
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Дата тижня має бути у форматі ISO 8601'),
];

// Єдина функція обробки помилок валідації для всіх endpoint'ів.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  console.log('Validation errors:', errors.array());

  return res.status(400).json({
    success: false,
    errors: errors.array().map((err) => ({ msg: err.msg, field: err.path }))
  });
};

module.exports = {
  registerValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  onboardingValidation,
  updateAuthValidation,
  updatePreferencesValidation,
  generateMenuValidation,
  updateMenuSlotValidation,
  clearMenuSlotValidation,
  explainMenuValidation,
  validate
};

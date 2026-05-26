const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const userController = require('../controllers/userController');
const {
  onboardingValidation,
  updateAuthValidation,
  updatePreferencesValidation,
  validate
} = require('../middleware/validator');

// Описує profile endpoint'и окремо від бізнес-логіки, яку виконує controller/service шар.
router.get('/profile', auth, userController.getProfile);
router.put('/onboarding', auth, onboardingValidation, validate, userController.completeOnboarding);
router.patch('/update-auth', auth, updateAuthValidation, validate, userController.updateAuth);
router.patch('/preferences', auth, updatePreferencesValidation, validate, userController.updatePreferences);

module.exports = router;

const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const homeController = require('../controllers/homeController');

// Повертає рекомендації для home page та окрему щоденну AI-підказку.
router.get('/recommendations', auth, homeController.getRecommendations);
router.get('/daily-suggestion', auth, homeController.getDailySuggestion);

module.exports = router;

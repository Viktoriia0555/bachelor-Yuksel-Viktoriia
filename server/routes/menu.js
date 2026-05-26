const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const menuController = require('../controllers/menuController');
const {
  generateMenuValidation,
  updateMenuSlotValidation,
  clearMenuSlotValidation,
  explainMenuValidation,
  validate
} = require('../middleware/validator');

// Описує weekly-menu ендпоїнти без перенесення бізнес-логіки в router.
router.get('/current', auth, menuController.getCurrentMenu);
router.post('/generate', auth, generateMenuValidation, validate, menuController.generateMenu);
router.put('/update-slot', auth, updateMenuSlotValidation, validate, menuController.updateSlot);
router.delete('/clear-slot', auth, clearMenuSlotValidation, validate, menuController.clearSlot);
router.post('/explain', auth, explainMenuValidation, validate, menuController.explainMenu);

module.exports = router;

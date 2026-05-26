const menuService = require('../services/menuService');
const { getRequestLanguage } = require('../utils/language');

// Приймає запит на поточне меню і повертає вже підготовлену UI-сітку.
async function getCurrentMenu(req, res) {
  try {
    const result = await menuService.getCurrentMenuForUser(req.user, req.query.startDate);
    res.json(result.view);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    res.status(500).send('Server error');
  }
}

// Приймає дані для автогенерації та делегує всю бізнес-логіку сервісу.
async function generateMenu(req, res) {
  try {
    const result = await menuService.generateMenuForUser(req.user, req.body.startDate);
    res.json({
      ...result.view,
      generationInfo: result.generationInfo
    });
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    res.status(500).send('Server error');
  }
}

// Приймає координати клітинки та рецепт від користувача і делегує оновлення сервісу.
async function updateSlot(req, res) {
  try {
    const result = await menuService.updateMenuSlotForUser(req.user, req.body);
    res.json(result.view);
  } catch (err) {
    if (err.message === 'User not found' || err.message === 'Recipe not found') {
      return res.status(404).json({ message: err.message });
    }

    if (err.message === 'Recipe already exists in this week') {
      return res.status(400).json({ message: err.message });
    }

    console.error(err.message);
    res.status(500).send('Server error');
  }
}

// Приймає координати клітинки та делегує очищення слота сервісному шару.
async function clearSlot(req, res) {
  try {
    const result = await menuService.clearMenuSlotForUser(req.user, req.body);
    res.json(result.view);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    res.status(500).send('Server error');
  }
}

// Тимчасова заглушка для майбутнього AI-пояснення тижневого меню.
async function explainMenu(req, res) {
  try {
    const result = await menuService.explainMenuForUser(req.user, req.body.startDate, getRequestLanguage(req));
    res.json(result);
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: err.message });
    }

    console.error(err.message);
    res.status(500).send('Server error');
  }
}

module.exports = {
  getCurrentMenu,
  generateMenu,
  updateSlot,
  clearSlot,
  explainMenu
};

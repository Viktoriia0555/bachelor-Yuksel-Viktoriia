const jwt = require('jsonwebtoken');


module.exports = function (req, res, next) {
  // Отримання токена з заголовка
  const token = req.header('x-auth-token');

  if (!token) {
    return res.status(401).json({ message: 'Немає токена, авторизацію відхилено' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.userId; // Додаємо ID користувача в об'єкт запиту
    next();
  } catch (err) {
    res.status(401).json({ message: 'Токен недійсний' });
  }
};
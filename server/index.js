const express = require('express');
const cors = require('cors');
const path = require('path');

require('dotenv').config();

const { connectDB, validateRequiredEnv } = require('./config/db');

try {
  validateRequiredEnv();
} catch (error) {
  console.error(`FATAL ERROR: ${error.message}`);
  process.exit(1);
}

const app = express();

// Middleware
app.use(express.json());
app.use(cors());
app.use('/static', express.static(path.join(__dirname, 'public')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/user', require('./routes/user'));
app.use('/api/recipes', require('./routes/recipes'));
app.use('/api/favorites', require('./routes/favorites'));
app.use('/api/home', require('./routes/home'));
app.use('/api/menu', require('./routes/menu'));

// Підключає правильну БД залежно від середовища, включно з окремою test DB.
connectDB().catch((error) => {
  console.error(error);
  process.exit(1);
});

if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;

const mongoose = require('mongoose');

// Повертає правильний MongoDB URI залежно від середовища запуску.
function getMongoUri() {
  if (process.env.NODE_ENV === 'test') {
    return process.env.MONGODB_TEST_URI;
  }

  return process.env.MONGODB_URI;
}

// Перевіряє, що критичні змінні середовища для поточного режиму задані.
function validateRequiredEnv() {
  const requiredEnv = ['JWT_SECRET'];

  if (process.env.NODE_ENV === 'test') {
    requiredEnv.push('MONGODB_TEST_URI');
  } else {
    requiredEnv.push('MONGODB_URI');
  }

  requiredEnv.forEach((name) => {
    if (!process.env[name]) {
      throw new Error(`FATAL ERROR: ${name} is not defined in environment variables.`);
    }
  });
}

// Створює з'єднання з MongoDB, використовуючи окрему БД для тестового режиму.
async function connectDB() {
  const mongoUri = getMongoUri();

  if (mongoose.connection.readyState !== 0) {
    return mongoose.connection;
  }

  await mongoose.connect(mongoUri);
  console.log(`MongoDB Connected (${process.env.NODE_ENV === 'test' ? 'test' : 'default'})...`);

  return mongoose.connection;
}

module.exports = {
  connectDB,
  getMongoUri,
  validateRequiredEnv
};

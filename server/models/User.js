const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  // Основні дані для входу
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },

  // Стан онбордингу (щоб знати, куди направляти юзера після входу)
  isOnboarded: { type: Boolean, default: false },

  // Цілі (enum гарантує, що в базу потраплять тільки ваші варіанти)
  goal: { 
    type: String, 
    enum: ['lose weight', 'gain weight', 'eat healthy', 'maintain weight'],
    default: 'eat healthy'
  },

  // Дієта
  dietType: { 
    type: String, 
    enum: ['balanced', 'vegan', 'vegetarian', 'pescatarian', 'gluten-free', 'dairy-free', 'high-protein', 'low-carb'],
    default: 'balanced'
  },

  // Алергії (масив рядків)
  allergies: [{ 
    type: String, 
    enum: ['nuts', 'soy', 'dairy', 'eggs', 'wheat', 'fish', 'gluten'] 
  }],

  // Налаштування прийомів їжі
  mealsPerDay: { type: Number, min: 2, max: 5, default: 3 },
  mealNames: { 
    type: [String], 
    default: ['Breakfast', 'Lunch', 'Dinner'] 
  },

  // Обмеження часу
  maxCookingTime: { type: Number, default: 60 }, // у хвилинах

  repeatMeals: { 
    type: Boolean, 
    default: true // Чи дозволяти повторення однієї і тієї ж страви кілька разів на тиждень
  }, 

  // Зв'язок з іншими колекціями
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' }],
  
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
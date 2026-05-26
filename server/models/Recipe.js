const mongoose = require('mongoose');

const RecipeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  ingredients: [{ type: String }], 
  instructions: [{ type: String }],
  calories: { type: Number },
  macros: {
    protein: Number,
    fat: Number,
    carbs: Number
  },
  servings: { type: Number },
  category: { 
    type: String, 
    enum: ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snacks', 'Salads', 'Soups', 'Main Course'] 
  },
  difficulty: { 
    type: String, 
    enum: ['Easy', 'Medium', 'Hard'], 
    default: 'Medium' 
  },
  dietaryParams: [{ type: String }], // vegan, vegetarian, pescatarian, etc. [cite: 20, 25]
  allergens: [{ type: String }],     // nuts, fish, dairy, etc.
  goals: [{ type: String }],         // weight loss, healthy
  prepTime: { type: Number, default: 60 }, // Час у хвилинах: 15, 30, 60 або 120 (default)
  imageUrl: { type: String, default: 'https://via.placeholder.com/300' }
});

module.exports = mongoose.model('Recipe', RecipeSchema);

export interface MacroSummary {
  protein: number;
  fat: number;
  carbs: number;
}

export interface RecipeSummary {
  _id: string;
  title: string;
  description?: string;
  category?: string;
  calories: number;
  prepTime: number;
  servings?: number;
  imageUrl?: string;
  dietaryParams: string[];
  allergens: string[];
  goals: string[];
  difficulty?: string;
  macros: MacroSummary;
}

export interface RecipeDetails extends RecipeSummary {
  ingredients: string[];
  instructions: string[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  isOnboarded: boolean;
  user?: AuthUser;
}

export interface FullUser extends AuthUser {
  favorites: string[];
  goal?: string;
  dietType?: string;
  allergies?: string[];
  mealsPerDay?: number;
  mealNames?: string[];
  maxCookingTime?: number;
  repeatMeals?: boolean;
  isOnboarded?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  goal?: string;
  dietType?: string;
  allergies: string[];
  mealsPerDay?: number;
  mealNames: string[];
  maxCookingTime?: number;
  repeatMeals?: boolean;
  isOnboarded?: boolean;
}

export interface WeeklyMenuSlot {
  slotKey: string;
  dayIndex: number;
  slotIndex: number;
  isCompleted: boolean;
  recipe: RecipeSummary | null;
}

export interface WeeklyMenuDay {
  dayIndex: number;
  dayName: string;
  slots: WeeklyMenuSlot[];
}

export interface WeeklyMenuGenerationInfo {
  fallbackApplied?: boolean;
  repeatedRecipesAllowed?: boolean;
  requiredSlots?: number;
  strictMatchedRecipes?: number;
  matchedRecipes?: number;
  appliedRelaxations?: string[];
  message?: string | null;
}

export interface WeeklyMenuResponse {
  startDate: string;
  configMealsPerDay: number;
  isStale: boolean;
  days: WeeklyMenuDay[];
  generationInfo?: WeeklyMenuGenerationInfo;
}

export interface RecipesListResponse {
  recipes: RecipeSummary[];
  totalPages: number;
  currentPage: number;
  totalRecipes: number;
}

export interface RecipeInsightResponse {
  recipeId: string;
  insight: string;
}

export interface DailySuggestionResponse {
  suggestion: string;
  context?: string;
  basedOnWeeklyMenu?: boolean;
}

export interface MenuExplanationResponse {
  explanation: string;
}

export interface ToggleFavoriteResponse {
  favorites: string[];
  isFavorite: boolean;
}

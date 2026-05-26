import { api } from '../../lib/api';
import type {
  RecipeDetails,
  RecipeInsightResponse,
  RecipesListResponse,
  ToggleFavoriteResponse,
} from '../../types/models';

export interface GetRecipesParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  diet?: string;
  minTime?: number;
  maxTime?: number;
  minCalories?: number;
  maxCalories?: number;
  difficulty?: string;
  goals?: string;
  allergens?: string;
  excludeIds?: string;
}

export async function getRecipes(params: GetRecipesParams = {}) {
  const { data } = await api.get<RecipesListResponse>('/recipes', { params });
  return data;
}

export async function getRecipeById(recipeId: string) {
  const { data } = await api.get<RecipeDetails>(`/recipes/${recipeId}`);
  return data;
}

export async function toggleFavorite(recipeId: string) {
  const { data } = await api.post<ToggleFavoriteResponse>(`/recipes/${recipeId}/favorite`);
  return data;
}

export async function getRecipeInsight(recipeId: string) {
  const { data } = await api.get<RecipeInsightResponse>(`/recipes/${recipeId}/insight`);
  return data;
}

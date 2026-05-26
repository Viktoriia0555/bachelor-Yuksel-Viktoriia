import { api } from '../../lib/api';
import type { RecipeSummary } from '../../types/models';

export interface GetFavoritesParams {
  page?: number;
  limit?: number;
}

export interface FavoritesResponse {
  recipes: RecipeSummary[];
  totalRecipes: number;
}

export async function getFavorites(params: GetFavoritesParams = {}) {
  const { data } = await api.get<FavoritesResponse>('/favorites', { params });
  return data;
}

import { api } from '../../lib/api';
import type { DailySuggestionResponse, RecipeSummary } from '../../types/models';

export interface RecommendationsResponse {
  recipes: RecipeSummary[];
  totalPages?: number;
  currentPage?: number;
  totalRecipes?: number;
  appliedRelaxations?: string[];
}

export interface GetRecommendationsParams {
  limit?: number;
}

export async function getRecommendations(params: GetRecommendationsParams = {}) {
  const { data } = await api.get<RecommendationsResponse>('/home/recommendations', { params });
  return data;
}

export async function getDailySuggestion() {
  const { data } = await api.get<DailySuggestionResponse>('/home/daily-suggestion');
  return data;
}

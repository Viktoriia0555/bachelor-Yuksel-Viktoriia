import { api } from '../../lib/api';
import type { UserProfile } from '../../types/models';

export interface UpdateAuthPayload {
  name?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
}

export interface UpdatePreferencesPayload {
  goal?: string;
  dietType?: string;
  allergies?: string[];
  mealsPerDay?: number;
  mealNames?: string[];
  maxCookingTime?: number;
  repeatMeals?: boolean;
}

export interface UpdatePreferencesResponse extends UserProfile {
  weeklyMenuInvalidated?: boolean;
}

interface UpdateAuthApiResponse {
  message: string;
  user: UserProfile;
}

interface UpdatePreferencesApiResponse {
  message: string;
  user: UserProfile;
  weeklyMenuInvalidated?: boolean;
}

export async function getProfile() {
  const { data } = await api.get<UserProfile>('/user/profile');
  return data;
}

export async function updateAuth(payload: UpdateAuthPayload) {
  const { data } = await api.patch<UpdateAuthApiResponse>('/user/update-auth', payload);
  return data.user;
}

export async function updatePreferences(payload: UpdatePreferencesPayload) {
  const { data } = await api.patch<UpdatePreferencesApiResponse>('/user/preferences', payload);
  return {
    ...data.user,
    weeklyMenuInvalidated: data.weeklyMenuInvalidated,
  };
}

export async function completeOnboarding(payload: UpdatePreferencesPayload) {
  const { data } = await api.put<UpdatePreferencesApiResponse>('/user/onboarding', payload);
  return {
    ...data.user,
    weeklyMenuInvalidated: data.weeklyMenuInvalidated,
  };
}

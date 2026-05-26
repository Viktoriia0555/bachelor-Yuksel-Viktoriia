import { api } from '../../lib/api';
import type { MenuExplanationResponse, WeeklyMenuResponse } from '../../types/models';

export interface UpdateMenuSlotPayload {
  dayIndex: number;
  slotIndex: number;
  recipeId: string;
}

export interface ClearMenuSlotPayload {
  dayIndex: number;
  slotIndex: number;
}

export interface GetCurrentMenuParams {
  startDate?: string;
}

export async function getCurrentMenu(params: GetCurrentMenuParams = {}) {
  const { data } = await api.get<WeeklyMenuResponse>('/menu/current', { params });
  return data;
}

export async function generateMenu() {
  const { data } = await api.post<WeeklyMenuResponse>('/menu/generate', {});
  return data;
}

export async function updateMenuSlot(payload: UpdateMenuSlotPayload) {
  const { data } = await api.put<WeeklyMenuResponse>('/menu/update-slot', payload);
  return data;
}

export async function clearMenuSlot(payload: ClearMenuSlotPayload) {
  const { data } = await api.delete<WeeklyMenuResponse>('/menu/clear-slot', { data: payload });
  return data;
}

export async function explainMenu() {
  const { data } = await api.post<MenuExplanationResponse>('/menu/explain', {});
  return data;
}

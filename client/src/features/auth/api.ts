import { api } from '../../lib/api';
import type { AuthResponse, FullUser } from '../../types/models';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordResponse {
  message: string;
  allowReset: boolean;
}

export interface GenericMessageResponse {
  message: string;
}

export async function register(payload: RegisterPayload) {
  const { data } = await api.post<AuthResponse>('/auth/register', payload);
  return data;
}

export async function login(payload: LoginPayload) {
  const { data } = await api.post<AuthResponse>('/auth/login', payload);
  return data;
}

export async function requestPasswordReset(payload: ForgotPasswordPayload) {
  const { data } = await api.post<ForgotPasswordResponse>('/auth/forgot-password', payload);
  return data;
}

export async function resetPassword(payload: ResetPasswordPayload) {
  const { data } = await api.post<GenericMessageResponse>('/auth/reset-password', payload);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get<FullUser>('/auth/me');
  return data;
}

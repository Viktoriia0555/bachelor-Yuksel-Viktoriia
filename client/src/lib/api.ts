import axios from 'axios';
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from '../i18n/constants';
import { getAuthToken } from './auth';

const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';

// Створює єдиний axios-клієнт для всього фронтенду з підстановкою JWT.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? DEFAULT_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  const language = window.localStorage.getItem(LANGUAGE_STORAGE_KEY) ?? DEFAULT_LANGUAGE;

  if (token) {
    config.headers['x-auth-token'] = token;
  }

  config.headers['x-language'] = language;

  return config;
});

// Дає простий helper для визначення повідомлення помилки без прив'язки сторінки до axios internals.
export function getApiErrorMessage(error: unknown, fallbackMessage = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const messageFromResponse = error.response?.data?.message;

    if (typeof messageFromResponse === 'string' && messageFromResponse.trim().length > 0) {
      return messageFromResponse;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallbackMessage;
}

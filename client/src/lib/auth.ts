const AUTH_TOKEN_KEY = 'rimenu.auth.token';
const AUTH_USER_NAME_KEY = 'rimenu.auth.user.name';

// CODEX: Повертає JWT із localStorage, якщо користувач уже авторизувався.
export function getAuthToken(): string | null {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

// CODEX: Зберігає JWT у браузері для наступних API-запитів.
export function setAuthToken(token: string): void {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
}

// CODEX: Прибирає токен під час logout або очищення сесії.
export function clearAuthToken(): void {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}

// CODEX: Дає змогу тимчасово показувати ім'я користувача в навігації до появи окремого state manager.
export function getStoredUserName(): string | null {
  return window.localStorage.getItem(AUTH_USER_NAME_KEY);
}

// CODEX: Зберігає ім'я користувача для швидкого відображення в UI shell.
export function setStoredUserName(name: string): void {
  window.localStorage.setItem(AUTH_USER_NAME_KEY, name);
}

// CODEX: Очищає локально збережене ім'я разом із завершенням сесії.
export function clearStoredUserName(): void {
  window.localStorage.removeItem(AUTH_USER_NAME_KEY);
}

export function clearAuthSession(): void {
  clearAuthToken();
  clearStoredUserName();
}

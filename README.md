# Назва проєкту: Rimenu
## Тема проєкту: "РОЗРОБЛЕННЯ ВЕБ-ПЛАТФОРМИ ДЛЯ ЗБЕРІГАННЯ ТА ФІЛЬТРАЦІЇ КУЛІНАРНИХ РЕЦЕПТІВ ІЗ ФУНКЦІЄЮ СТВОРЕННЯ ПЕРСОНАЛЬНОГО МЕНЮ КОРИСТУВАЧА"
## ПІБ: Юксел Вікторія Ерханівна
## і'мя та посада наукового співробітника:
## Райтер Орест Костянтинович, PhD, викладач ПЗВО «ІТ СТЕП Університет»

## Опис проєкту: 
## Rimenu — веб-платформа для зберігання, фільтрації та персоналізованого планування кулінарних рецептів з AI-рекомендаціями та автоматичним формуванням меню на основі вподобань користувача.


## Як запустити проєкт

### 1. Встановіть Docker Desktop

Потрібно встановити:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

Після встановлення:

- відкрийте Docker Desktop
- дочекайтеся, поки Docker Engine повністю запуститься

### 2. Отримайте код проєкту

Склонуйте репозиторій або відкрийте вже наявну локальну копію проєкту.

### 3. Створіть базу даних у MongoDB Atlas

Потрібно:

1. Увійти на [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Створити новий cluster
3. Створити database user
4. Додати доступ за IP-адресою
   Для розробки можна тимчасово дозволити `0.0.0.0/0`
5. Скопіювати connection string

Приклад:

```env
MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/recipe_platform?retryWrites=true&w=majority
MONGODB_TEST_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/recipe_platform_test?retryWrites=true&w=majority
```

### 4. Отримайте Gemini key у Google AI Studio

Потрібно:

1. Увійти на [Google AI Studio](https://aistudio.google.com/)
2. Створити API ключ (Default Gemini project)
3. Скопіювати ключ

Приклад:

```env
GEMINI_API_KEY=YOUR_COPIED_GEMINI_API_KEY
```

### 5. Налаштуйте `.env`

У папці [server](/recipe_platform/server) створіть файл `.env`.

Мінімально потрібні змінні:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
MONGODB_TEST_URI=your_test_mongodb_atlas_connection_string
JWT_SECRET=your_strong_secret_key
PORT=5000
GEMINI_API_KEY=YOUR_COPIED_GEMINI_API_KEY
```

Пояснення:

- `MONGODB_URI` — основна база даних
- `MONGODB_TEST_URI` — окрема база даних для тестів
- `JWT_SECRET` — секретний ключ для JWT
- `PORT` — порт backend
- `GEMINI_API_KEY` — API ключ для роботи Gemini

### 6. Запустіть проєкт

У корені проєкту виконайте:

```bash
docker-compose up --build
```

Після запуску:

- frontend буде доступний на `http://localhost:5173`
- backend буде доступний на `http://localhost:5000`

### 8. Заповнення БД рецептами

У папці [server](/recipe_platform/server) у терміналі пропишіть

```bash
docker-compose exec server npm run recipes:data -- restore
```

### 9. Зупинка проєкту

```bash
docker-compose down
```

## Технологічний стек

### Backend

- Node.js
- Express — REST API та middleware
- MongoDB + Mongoose — збереження користувачів, рецептів і тижневих меню
- JWT + bcryptjs — автентифікація та захист паролів
- Google Gemini через `@google/genai` — короткі персоналізовані AI-тексти

### Frontend

- React + TypeScript — компонентний UI з типізованими моделями API
- Vite — локальний dev server і production build
- React Router — публічні auth/onboarding та захищені сторінки застосунку
- Axios — спільний HTTP-клієнт для REST API
- i18next + react-i18next — переклад інтерфейсу англійською та українською
- CSS Modules + design tokens — ізольовані адаптивні стилі та спільна тема
- Lucide React — інтерактивні іконки у компонентах

### Інфраструктура

- Docker
- Docker Compose
- MongoDB Atlas

## Корисні команди

### Експорт, імпорт і локальні фото рецептів

Універсальний script `recipe-data-cli.js` працює тільки з колекцією рецептів. За замовчуванням JSON-файл має назву `recipes_backup.json` і створюється або читається у папці `server`.

Перед будь-яким масовим оновленням рецептів створіть JSON backup:

```bash
docker-compose exec server npm run recipes:data -- export
```

Назву файла можна задати вручну:

```bash
docker-compose exec server npm run recipes:data -- export --file recipes_before_images.json
```

Призначення локальних зображень спершу можна перевірити без запису в БД:

```bash
docker-compose exec server npm run recipes:data -- images --dry-run
```

Для фактичного призначення зображень:

```bash
docker-compose exec server npm run recipes:data -- images
```

Команда бере файли з `server/public/recipe-images/ff`, де назва файла без розширення має дорівнювати `_id` рецепта. Рецептам із відповідним файлом записується URL `ff`-зображення, а всім іншим — `/static/recipe-images/dish.png`. Якщо сервер доступний не на `http://localhost:5000`, використайте `--base-url` або змінну `IMAGE_BASE_URL`.

Повернути рецепти з default backup-файла можна через імпорт із попередньою перевіркою:

```bash
docker-compose exec server npm run recipes:data -- import --dry-run
docker-compose exec server npm run recipes:data -- import
```

Або імпортувати вибраний JSON-файл:

```bash
docker-compose exec server npm run recipes:data -- import --file recipes_before_images.json
```

Імпорт виконує upsert за `_id`: наявні рецепти замінюються даними з файла, відсутні додаються, а рецепти, яких немає у JSON, не видаляються.

Щоб однією командою імпортувати recipes backup, а після успішного імпорту призначити локальні `ff`/`dish.png` зображення, використайте `restore`:

```bash
docker-compose exec server npm run recipes:data -- restore --dry-run
docker-compose exec server npm run recipes:data -- restore
```

Із вибраним JSON-файлом:

```bash
docker-compose exec server npm run recipes:data -- restore --file recipes_before_images.json
```

У режимі `--dry-run` обидва кроки лише показують майбутні зміни; без цього ключа команда спочатку виконує імпорт, а тільки після його успішного завершення оновлює `imageUrl`.

### Запуск тестів через test DB

```bash
docker-compose exec server npm run test:docker
```

## Архітектура бекенду

Backend організований по шарах:

- `routes` — опис endpoint’ів
- `controllers` — приймають HTTP-запит і формують response
- `services` — містять бізнес-логіку
- `models` — описують MongoDB-схеми
- `middleware` — авторизація, валідація та службова логіка

## Архітектура фронтенду

Frontend розміщений у `client/src` і організований навколо сторінок та функціональних модулів:

- `main.tsx` підключає i18n, глобальні стилі та запускає React-застосунок
- `app/router.tsx` описує маршрути й захищає внутрішні сторінки через наявність JWT
- `components/layout` містить загальну оболонку авторизованої частини та `TopNav` з перемиканням мови
- `features/auth` реалізує welcome/start, login/register, відновлення пароля та onboarding
- `features/home`, `recipes`, `favorites`, `menu`, `profile` містять сторінки, компоненти та API-виклики відповідних розділів
- `lib/api.ts` створює єдиний Axios-клієнт і автоматично додає токен та обрану мову до запитів
- `i18n/locales` зберігає UI-переклади за namespaces; обрана мова зберігається у `localStorage`
- `styles/tokens.css`, CSS Modules і `assets` формують дизайн-систему, адаптивні стилі та зображення

### Сторінки та навігація

Публічна частина:

- `/auth/welcome` і `/auth/start` — вступні екрани
- `/auth/login`, `/auth/register` — автентифікація
- `/auth/forgot-password`, `/auth/check-email`, `/auth/reset-password`, `/auth/reset-success` — відновлення пароля
- `/auth/onboarding/goal`, `/auth/onboarding/diet`, `/auth/onboarding/allergies`, `/auth/onboarding/meals` — налаштування нового профілю

Після авторизації `AppShell` показує загальну навігацію та сторінки:

- `/` — Home із рекомендаціями та щоденною AI-порадою
- `/recipes` і `/recipes/:recipeId` — каталог і деталі рецепта з AI insight
- `/favorites` — улюблені рецепти
- `/my-menu` — weekly menu та його AI-пояснення
- `/profile` — персональні та харчові налаштування

### Як frontend звертається до backend

Компонент сторінки викликає функцію із `features/*/api.ts`, а вона надсилає запит через спільний Axios-клієнт на `http://localhost:5000/api` або адресу з `VITE_API_URL`. Для авторизованого користувача клієнт автоматично надсилає JWT у `x-auth-token`. Для локалізованих AI-відповідей у кожен запит також додається `x-language` зі значенням `en` або `uk`.

Backend приймає запит у `routes`, перевіряє авторизацію й дані, передає роботу в `controllers` та `services`, читає або змінює MongoDB і повертає JSON-відповідь. Зображення рецептів сервер віддає як статичні файли через `/static`.

## Загальні правила API

- Base URL у локальному Docker-середовищі: `http://localhost:5000/api`
- Тіло запитів і відповіді API використовують JSON
- Захищені маршрути вимагають header `x-auth-token: <JWT>`
- AI-маршрути приймають `x-language: en|uk`; за відсутності значення використовується англійська
- Frontend підставляє `x-auth-token` і `x-language` автоматично через Axios interceptor

## Auth API

### `POST /api/auth/register`

Реєструє нового користувача.

Body:

- `name`
- `email`
- `password`

### `POST /api/auth/login`

Авторизує користувача та повертає JWT.

Body:

- `email`
- `password`

### `POST /api/auth/forgot-password`

Перевіряє, чи існує користувач із таким email.

Body:

- `email`

### `POST /api/auth/reset-password`

Оновлює пароль користувача.

Body:

- `email`
- `newPassword`
- `confirmPassword`

### `GET /api/auth/me`

Повертає поточного авторизованого користувача.

Headers:

- `x-auth-token`

## User / Profile API

### `PUT /api/user/onboarding`

Створює або оновлює харчовий профіль користувача під час першого налаштування.

Headers:

- `x-auth-token`

Body:

- `goal`
- `dietType`
- `allergies`
- `mealsPerDay`
- `mealNames`
- `maxCookingTime`
- `repeatMeals`

### `GET /api/user/profile`

Повертає повний профіль користувача для profile page.

Headers:

- `x-auth-token`

### `PATCH /api/user/update-auth`

Оновлює auth-частину профілю.

Headers:

- `x-auth-token`

Body:

- `name` `optional`
- `email` `optional`
- `currentPassword` `required only when changing password`
- `newPassword` `required only when changing password`
- `confirmPassword` `required only when changing password`

### `PATCH /api/user/preferences`

Оновлює food preferences окремо від onboarding.

Headers:

- `x-auth-token`

Body:

- `goal` `optional`
- `dietType` `optional`
- `allergies` `optional`
- `mealsPerDay` `optional`
- `mealNames` `optional`
- `maxCookingTime` `optional`
- `repeatMeals` `optional`

## Recipes API

### `GET /api/recipes`

Повертає список рецептів із пошуком, фільтрами та пагінацією.

Опційний query:

- `page`
- `limit`
- `search`
- `category`
- `diet`
- `difficulty`
- `goals`
- `minTime`
- `maxTime`
- `minCalories`
- `maxCalories`
- `allergens`
- `excludeIds`

### `GET /api/recipes/:id`

Повертає деталі одного рецепта.

### `GET /api/recipes/:id/insight`

Повертає короткий AI insight для сторінки деталей рецепта: основну перевагу страви з погляду поживності або практичності.

Headers:

- `x-auth-token`
- `x-language: en|uk` `optional`

Response:

```json
{
  "insight": "This dish is a strong source of protein for the day."
}
```

### `POST /api/recipes/:id/favorite`

Додає або прибирає рецепт зі списку улюблених.

Headers:

- `x-auth-token`

## Favorites API

### `GET /api/favorites`

Повертає повні картки улюблених рецептів у форматі, зручному для сторінки Favorites.

Headers:

- `x-auth-token`

## Home API

### `GET /api/home/recommendations`

Повертає персональні рекомендації для home page.

Особливості:

- використовує food preferences користувача
- не включає вже улюблені рецепти
- може застосовувати м’який fallback по goal і часу

Headers:

- `x-auth-token`

### `GET /api/home/daily-suggestion`

Повертає коротку щоденну AI-підказку для інформаційного блоку на home page. Підказка використовує food preferences користувача та, якщо воно існує, меню на поточний тиждень.

Headers:

- `x-auth-token`
- `x-language: en|uk` `optional`

Response:

```json
{
  "suggestion": "Keep meals simple today and lean on your quickest recipes.",
  "context": "gemini",
  "basedOnWeeklyMenu": true
}
```

## Weekly Menu API

### `GET /api/menu/current`

Повертає повну UI-сітку поточного тижня.

Headers:

- `x-auth-token`

Опційний query:

- `startDate`

### `POST /api/menu/generate`

Генерує weekly menu на основі профілю користувача.

Headers:

- `x-auth-token`

Опційний body:

- `startDate`

### `PUT /api/menu/update-slot`

Додає або замінює рецепт у конкретній клітинці.

Headers:

- `x-auth-token`

Body:

- `startDate` `optional`
- `dayIndex`
- `slotIndex`
- `recipeId`

### `DELETE /api/menu/clear-slot`

Очищає конкретну клітинку weekly menu.

Headers:

- `x-auth-token`

Body:

- `startDate` `optional`
- `dayIndex`
- `slotIndex`

### `POST /api/menu/explain`

Повертає короткий AI-висновок щодо збалансованості та практичності поточного weekly menu.

Headers:

- `x-auth-token`
- `x-language: en|uk` `optional`

Body:

- `startDate` `optional`

Response:

```json
{
  "explanation": "This weekly plan balances quick meals with varied options across the week."
}
```

## AI API та локалізація відповідей

Текстова AI-функціональність реалізована на backend, а не у браузері: API key не потрапляє у frontend. Сервіси формують короткий контекстний prompt і передають його до моделі Gemini `gemini-2.5-flash-lite`.

| Endpoint | Де використовується у UI | Контекст для генерації |
| --- | --- | --- |
| `GET /api/recipes/:id/insight` | Details сторінка рецепта | назва, калорії, час, dietary parameters, goals і macros рецепта |
| `GET /api/home/daily-suggestion` | Home, блок щоденної поради | профіль користувача та заплановані страви на сьогодні |
| `POST /api/menu/explain` | Weekly Menu | заповнені слоти меню, назви страв і калорії |

Мова відповіді визначається header `x-language`, який frontend надсилає зі збереженого в `localStorage` перемикача мови. Підтримуються `en` і `uk`; якщо header відсутній або невідомий, backend використовує `en`.

Якщо `GEMINI_API_KEY` не налаштований, сервіс недоступний або перевищено timeout, API не ламає сторінку: сервіс повертає детермінований локалізований fallback-текст на основі тих самих даних. Таким чином Home, Recipe Details і Weekly Menu залишаються працездатними без зовнішнього AI-виклику.

## Weekly Menu Logic

- у БД зберігаються лише заповнені слоти
- сервер повертає повну сітку `7 x mealsPerDay`
- `recipe.category` використовується як soft hint для генератора
- ручне розміщення рецепта не обмежується `recipe.category`
- favorites мають вищий пріоритет під час автогенерації
- якщо `repeatMeals=false`, backend блокує дублікати і при manual update
- якщо суворого пулу не вистачає, генератор переходить до контрольованого fallback
- алергени не послаблюються під час fallback

## Weekly Menu Staleness

Після зміни критичних food preferences поточне меню не видаляється, а позначається як застаріле через `isStale`.

До критичних змін належать:

- `dietType`
- `allergies`
- `goal`
- `mealsPerDay`
- `maxCookingTime`

Коли користувач повторно генерує weekly menu, `isStale` скидається в `false`.

## Testing

У проєкті є:

- інтеграційні тести для `auth`
- інтеграційні тести для `user/profile`
- інтеграційні тести для `recipes`
- інтеграційні тести для `favorites`
- інтеграційні тести для `home`
- інтеграційні тести для `weekly menu`
- unit-тести для `menuService`
- unit-тести для explain/AI provider layer

Рекомендований запуск:

```bash
docker-compose exec server npm run test:docker
```

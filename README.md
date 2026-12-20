# REST API Дошки оголошень

REST API для дошки оголошень з JWT-автентифікацією, авторизацією, контролем доступу, базовою безпекою, логуванням та завантаженням фотографій. Реалізовано в рамках курсового завдання магістратури.

## Загальний опис

REST API обслуговує клієнтів (React-застосунки, мобільні додатки тощо) через HTTP-запити.

Користувачі можуть публікувати, редагувати та видаляти власні оголошення. Анонімні відвідувачі можуть переглядати список оголошень та їхні деталі.

Для створення оголошення потрібна реєстрація. Редагувати та видаляти можна лише власні оголошення.

Автентифікація реалізована через JWT:

- Access token — 15 хвилин.
- Refresh token — 7 днів.
- Token rotation для refresh токенів.

Застосунок підтримує завантаження фотографій оголошень до Cloudinary. У базі даних зберігається лише URL фотографії.

## Технологічний стек

| Технологія | Опис |
| --- | --- |
| Node.js | Середовище виконання |
| TypeScript | Типізація JavaScript |
| Express 5 | Веб-фреймворк |
| PostgreSQL | База даних |
| Prisma 7 | ORM для бази даних |
| Docker | Запуск PostgreSQL |
| Zod | Валідація вхідних даних |
| bcrypt | Хешування паролів |
| jsonwebtoken | JWT-автентифікація |
| @asteasolutions/zod-to-openapi | Генерація OpenAPI документації |
| swagger-ui-express | Swagger UI |
| dotenv | Змінні середовища |
| Helmet | Безпечні HTTP-заголовки |
| CORS | Контроль дозволених origins |
| express-rate-limit | Обмеження кількості запитів |
| Pino, pino-http, pino-pretty | Логування |
| Multer | Завантаження файлів |
| Cloudinary | Хмарне зберігання фотографій |
| Vitest | Тестування |

## Встановлення

1. Встановіть залежності:

```bash
npm ci
```

2. Запустіть PostgreSQL через Docker:

```bash
docker run --name announcements-db -e POSTGRES_USER=user -e POSTGRES_PASSWORD=password -e POSTGRES_DB=announcements -p 127.0.0.1:5432:5432 -d postgres
```

Якщо контейнер вже створений:

```bash
docker start announcements-db
```

3. Створіть файл `.env` на основі `.env.example`.

Для Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

4. Налаштуйте змінні середовища:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgresql://user:password@localhost:5432/announcements
JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

TEST_USER_PASSWORD=
```

Для роботи з фотографіями необхідно вказати дані власного облікового запису Cloudinary.

Для створення тестового користувача необхідно вказати пароль у змінній `TEST_USER_PASSWORD`.

Файл `.env` не комітиться до Git.

5. Застосуйте міграції та згенеруйте Prisma Client:

```bash
npm run prisma:migrate
npm run prisma:generate
```

6. За необхідності створіть тестового користувача:

```bash
npm run seed
```

7. Запустіть проєкт:

```bash
npm run dev
```

## Тестовий користувач

Для створення тестового користувача використовується файл `seed.ts`.

```bash
npm run seed
```

Скрипт створює користувача з такими даними:

| Поле | Значення |
| --- | --- |
| Username | `test_user` |
| Email | `test_user@example.com` |
| Name | `Test User` |
| Password | Значення `TEST_USER_PASSWORD` з файлу `.env` |

Пароль зберігається у базі даних у вигляді bcrypt-хешу.

Якщо користувач вже існує, скрипт не створює його повторно та не змінює його дані.

Seed-скрипт доступний лише у режимі development.

## Маршрути

### Auth

| Метод | Шлях | Опис | Auth |
| --- | --- | --- | --- |
| POST | `/auth/register` | Реєстрація користувача | Ні |
| POST | `/auth/login` | Вхід користувача | Ні |
| POST | `/auth/refresh` | Оновлення токенів | Ні |
| POST | `/auth/logout` | Вихід | Так |
| GET | `/auth/me` | Профіль поточного користувача | Так |

### Оголошення

| Метод | Шлях | Опис | Auth |
| --- | --- | --- | --- |
| GET | `/announcements` | Список з пагінацією, пошуком та сортуванням | Ні |
| GET | `/announcements/:id` | Деталі оголошення | Ні |
| POST | `/announcements` | Створення оголошення | Так |
| PATCH | `/announcements/:id` | Часткове оновлення власного оголошення | Так |
| DELETE | `/announcements/:id` | Видалення власного оголошення | Так |

## Параметри запитів

### GET /announcements

| Параметр | Тип | Опис |
| --- | --- | --- |
| `search` | query | Пошук за назвою без урахування регістру |
| `sort` | query | `newest` (за замовчуванням) або `oldest` |
| `page` | query | Номер сторінки, 10 записів на сторінку |

### POST /auth/register

| Поле | Вимоги |
| --- | --- |
| `username` | Рядок, обов'язковий, 3–30 символів |
| `email` | Email, обов'язковий |
| `password` | Рядок, обов'язковий, мінімум 6 символів |
| `name` | Рядок, обов'язковий, мінімум 2 символи |

### POST /announcements

Запит надсилається у форматі `multipart/form-data`.

| Поле | Вимоги |
| --- | --- |
| `title` | Рядок, обов'язковий, 5–50 символів |
| `description` | Рядок, обов'язковий, мінімум 10 символів |
| `price` | Число, обов'язкове, більше 0 |
| `category` | Обов'язкове значення: `sale`, `service`, `job`, `other` |
| `image` | Необов'язковий файл JPEG, PNG або GIF, до 5 МБ |

### PATCH /announcements/:id

Використовує ті самі правила валідації, але всі поля необов'язкові.

У запиті має бути присутнім хоча б одне поле або фотографія.

## Безпека

- Helmet встановлює безпечні HTTP-заголовки.
- CORS дозволяє запити з origins, зазначених у `ALLOWED_ORIGINS`.
- Rate limiting обмежує auth-маршрути до 10 запитів з однієї IP-адреси за 15 хвилин.
- Захищені маршрути використовують JWT-автентифікацію.
- Редагувати та видаляти оголошення може лише його власник.

## Логування

Логер Pino ініціалізується у файлі `src/logger.ts`.

Через pino-http автоматично логуються HTTP-запити.

Додатково логуються:

- Реєстрація користувача.
- Вхід користувача.
- Створення оголошення.
- Завантаження фотографії.

У режимі development використовується pino-pretty для зручного читання логів.

У режимі production логи виводяться у форматі JSON. Для цього необхідно встановити `NODE_ENV=production`.

Повний стек необроблених серверних помилок логується через централізований error handler.

## Завантаження фотографій

Маршрути POST та PATCH для оголошень підтримують завантаження фотографій.

Multer тимчасово зберігає файл у директорії `uploads/`.

Дозволені формати: JPEG, PNG, GIF. Максимальний розмір файлу — 5 МБ.

Після завантаження до Cloudinary тимчасовий файл видаляється.

У базі даних зберігається URL фотографії у полі `imageUrl`.

Якщо фотографію не завантажено під час створення оголошення, поле `imageUrl` має значення `null`.

## Структура проєкту

```
Announcements-REST-API-Production/
├── prisma/
│   ├── schema.prisma
│   ├── client.ts
│   └── migrations/
├── src/
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   └── announcements.controller.ts
│   ├── middleware/
│   │   ├── authenticate.ts
│   │   ├── validate.ts
│   │   └── upload.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   └── announcements.routes.ts
│   ├── validators/
│   │   ├── auth.validator.ts
│   │   └── announcements.validator.ts
│   ├── logger.ts
│   └── openapi.ts
├── tests/
│   └── auth.test.ts
├── uploads/
│   └── .gitkeep
├── app.ts
├── seed.ts
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── prisma.config.ts
├── vitest.config.ts
└── README.md
```

## Доступні скрипти

| Команда | Опис |
| --- | --- |
| `npm run dev` | Запуск з автоматичним перезапуском |
| `npm start` | Запуск застосунку без watch-режиму |
| `npm run prisma:migrate` | Створення та застосування міграцій |
| `npm run prisma:generate` | Генерація Prisma Client |
| `npm run seed` | Створення тестового користувача |
| `npm test` | Запуск тестів |
| `npm run test:watch` | Запуск тестів у watch-режимі |
| `npx tsc --noEmit` | Перевірка TypeScript |

## Документація API

Swagger UI доступний за адресою:

http://localhost:3000/api-docs/

Документація містить усі маршрути API, схеми запитів та успішних відповідей, авторизацію через bearerAuth та підтримку завантаження фотографій.

Для роботи із захищеними маршрутами необхідно отримати access token через `/auth/register` або `/auth/login` та вказати його у вікні Authorize.

## Prisma schema

Три моделі: `User`, `RefreshToken`, `Announcement`.

- `User` — `username`, хешований `password`, `email`, `name`, `createdAt`.
- `RefreshToken` — унікальний `token` та зв'язок з `User`.
- `Announcement` — `title`, `description`, `price`, `category`, необов'язкове поле `imageUrl`, зв'язок з `User`, `createdAt`, `updatedAt`.

Для категорій використовується enum `Category`:

- `sale`
- `service`
- `job`
- `other`

При видаленні користувача його оголошення та refresh токени видаляються з бази даних каскадно.

## Тестування

Для тестування використовується Vitest.

Реалізовано три unit-тести для схеми реєстрації:

- Перевірка валідних даних.
- Перевірка невалідного email.
- Перевірка пароля довжиною менше 6 символів.

Запуск тестів:

```bash
npm test
```

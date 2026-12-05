# Эксплуатационная памятка

## Запуск

Требуются Node.js 24, npm, PostgreSQL 18 и Docker Compose v2.

Для локального запуска:

1. Скопировать `.env.example` в `.env`.
2. Указать локальный пароль PostgreSQL.
3. Установить зависимости.
4. Подготовить учебную базу.
5. Запустить API.

```bash
npm ci
npm run db:prepare
npm start
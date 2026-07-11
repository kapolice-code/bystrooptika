# Быстрооптика

Онлайн-сервис вставки линз в оправу с доставкой по России.
Три сценария: своя оправа · наша оправа · оправа с маркетплейса.

## Публикация в интернет

Пошаговая инструкция: GitHub, Vercel, автодеплой, переменные окружения —  
см. **[docs/DEPLOY.md](docs/DEPLOY.md)**.

## Запуск локально

```bash
export PATH="$PWD/.local/node/bin:$PATH"
npm install
npx prisma db push          # создаёт SQLite dev.db
npm run dev                  # http://localhost:3000
```

## Структура

```
src/
  app/                       # маршруты Next.js (App Router)
    (public)                 # / /lenses /frames /order /marketplace
    admin/                   # /admin (защищено middleware)
    api/                     # /api/orders /api/promo /api/admin/*
  components/                # React-компоненты
  data/lenses.json           # каталог линз (редактируется вручную)
  lib/                       # auth, pricing, db, rate-limit, order-sync
  middleware.ts              # проверка сессии для /admin/*
prisma/schema.prisma         # схема БД
```

## Админка

`/admin/login` → введите пароль из `ADMIN_PASSWORD`.

Что можно:
- список всех заказов с фильтром по статусу и поиском (телефон / ID / город / линза),
- открыть заказ и посмотреть рецепт, доставку, финансы,
- сменить статус (Ожидает оплаты / Оплачен / Ждём оправу / В работе / Отправлен / Завершён / Отменён).

Сессия действует 12 часов, подписана HMAC-SHA256, кука `httpOnly` + `SameSite=Lax`.

## Переменные окружения

Файл `.env` (для примера — `.env.example`):

| Переменная               | Обязательно  | Описание                                                              |
|--------------------------|--------------|-----------------------------------------------------------------------|
| `DATABASE_URL`           | да           | `file:./dev.db` для SQLite (dev) или `postgres://…` для прод          |
| `ADMIN_PASSWORD`         | в проде      | Пароль от `/admin`. Смените дефолт `admin123`.                        |
| `ADMIN_SESSION_SECRET`   | в проде      | Секрет ≥16 симв. для подписи кук. `openssl rand -hex 32`              |
| `ORDER_WEBHOOK_URL`      | нет          | Webhook для синхронизации заказа (Google Sheets / Telegram / n8n)     |
| `NEXT_PUBLIC_APP_URL`    | нет          | Публичный URL сайта                                                   |

## Синхронизация заказов с Google Sheets

1. Откройте Google-таблицу.
2. **Extensions → Apps Script**, вставьте:
   ```js
   function doPost(e) {
     const d = JSON.parse(e.postData.contents);
     SpreadsheetApp.getActiveSheet().appendRow([
       new Date(), d.orderId, d.phone, d.lensName,
       d.city, d.deliveryProvider, d.total, JSON.stringify(d)
     ]);
     return ContentService.createTextOutput(JSON.stringify({ok:true}));
   }
   ```
3. **Deploy → New deployment → Web app**, Access: **Anyone**.
4. Скопируйте URL и положите в `.env` как `ORDER_WEBHOOK_URL`.
5. Каждый новый заказ будет автоматически появляться в таблице.

Аналогично можно повесить Telegram-бота (через свой прокси / n8n / Zapier / Make).

## Безопасность

Включено «из коробки»:
- **HTTP-заголовки**: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Strict-Transport-Security`, `Permissions-Policy` (см. `next.config.ts`).
- **HttpOnly + SameSite=Lax + Secure** куки для админ-сессии.
- **HMAC-SHA256** подписи кук через Web Crypto API.
- **Rate limiting** (in-memory sliding window):
  - `/api/orders` — 5 заказов / час / IP,
  - `/api/promo` — 30 проверок / мин / IP,
  - `/api/admin/login` — 10 попыток / мин / IP.
- **Zod-валидация** всех входящих JSON’ов, ограничения по длине полей.
- **Prisma** — параметризованные запросы, SQL-инъекции невозможны.
- **React** — автоматический экранинг HTML, XSS не проходят через контент.
- **`poweredByHeader: false`** — не палим версию Next.
- Пароль сравнивается **timing-safe**, чтобы не утекало по таймингу.

Что стоит сделать перед выкаткой в прод:
1. Смените `ADMIN_PASSWORD` на длинный.
2. Сгенерируйте `ADMIN_SESSION_SECRET`: `openssl rand -hex 32`.
3. Перейдите с SQLite на PostgreSQL (`DATABASE_URL="postgres://…"`, `npx prisma db push`).
4. Разверните за HTTPS (Vercel / Railway / любой reverse-proxy с Let's Encrypt).
5. Ограничьте `/admin` по IP через nginx / Vercel Firewall, если хотите ещё жёстче.
6. Настройте бэкапы БД (для Postgres — снапшоты, для webhook — Google Sheets держит историю).
7. При масштабировании на >1 инстанс замените in-memory rate limit на Redis / Upstash.

## Скрипты

```bash
npm run dev          # dev-сервер
npm run build        # прод-сборка
npm run start        # прод-сервер
npm run lint         # ESLint
npm run db:push      # применить схему Prisma
npm run db:generate  # сгенерировать клиент Prisma
```
# bystrooptika

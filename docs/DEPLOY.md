# Публикация сайта в интернет

Пошаговая инструкция: загрузить код на GitHub, получить публичную ссылку и настроить автоматическое обновление сайта при каждом изменении кода.

> **Важно:** GitHub хранит только код. Чтобы сайт был доступен по ссылке в интернете, нужен хостинг. Для Next.js рекомендуется **Vercel** (бесплатный тариф, автодеплой из GitHub).

---

## Часть A. Настройка доступа к GitHub

Выберите один из трёх способов.

### Способ 1 — GitHub CLI (самый простой)

1. Установите [GitHub CLI](https://cli.github.com/) (если ещё нет).
2. В терминале выполните:

```bash
gh auth login
```

3. Выберите:
   - **GitHub.com**
   - **HTTPS** (проще) или **SSH**
   - Войти через браузер (Login with a web browser)
4. Скопируйте код из терминала, вставьте на странице GitHub и подтвердите доступ.

Проверка:

```bash
gh auth status
```

Должно показать: `Logged in to github.com`.

---

### Способ 2 — SSH-ключ

1. Сгенерируйте ключ (замените email на свой):

```bash
ssh-keygen -t ed25519 -C "ваш@email.com" -f ~/.ssh/id_ed25519_github
```

Нажмите Enter на все вопросы (можно без пароля).

2. Скопируйте публичный ключ:

```bash
cat ~/.ssh/id_ed25519_github.pub
```

3. Откройте GitHub → **Settings** → **SSH and GPG keys** → **New SSH key**.
4. Вставьте скопированный текст, сохраните.

5. Добавьте ключ в ssh-agent (macOS):

```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519_github
```

6. Проверка:

```bash
ssh -T git@github.com
```

Должно ответить: `Hi <username>! You've successfully authenticated...`

---

### Способ 3 — HTTPS с токеном (Personal Access Token)

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token**.
2. Поставьте галочку **repo** (полный доступ к репозиториям).
3. Скопируйте токен — он показывается один раз!

При `git push` Git спросит логин и пароль:
- **Логин** — ваш username на GitHub
- **Пароль** — вставьте токен (не обычный пароль от аккаунта)

Чтобы не вводить каждый раз (macOS):

```bash
git config --global credential.helper osxkeychain
```

---

## Часть B. Создание репозитория и первый push

Выполняйте команды из папки проекта:

```bash
cd /Users/vasiapupkin/Projects/bystrooptika
```

### 1. Проверьте, что секреты не попадут в Git

Эти файлы **не должны** загружаться на GitHub (уже прописаны в `.gitignore`):

| Файл / папка      | Почему нельзя коммитить        |
|-------------------|--------------------------------|
| `.env`            | пароли и секреты               |
| `prisma/dev.db`   | локальная база данных          |
| `node_modules/`   | зависимости (тяжёлые)          |
| `.next/`          | временные файлы сборки         |
| `.local/`         | локальный Node.js              |

Проверка перед коммитом:

```bash
git status
```

В списке **не должно** быть `.env`, `dev.db`, `node_modules`.

### 2. Инициализируйте Git и сделайте первый коммит

```bash
git init
git add .
git status          # ещё раз убедитесь — нет .env и dev.db
git commit -m "Первый коммит: сайт Быстрооптика"
```

### 3. Создайте репозиторий на GitHub

**Через GitHub CLI:**

```bash
gh repo create bystrooptika --public --source=. --remote=origin --push
```

**Или вручную:**

1. Откройте [github.com/new](https://github.com/new)
2. Имя: `bystrooptika` (или любое)
3. **Public** — чтобы код был виден (сайт всё равно на Vercel)
4. **Не** ставьте галочки «Add README» / «Add .gitignore» — они уже есть локально
5. Нажмите **Create repository**
6. Выполните команды, которые GitHub покажет на странице:

```bash
git remote add origin git@github.com:ВАШ_ЛОГИН/bystrooptika.git
# или для HTTPS:
# git remote add origin https://github.com/ВАШ_ЛОГИН/bystrooptika.git

git branch -M main
git push -u origin main
```

После этого код будет на GitHub по адресу:  
`https://github.com/ВАШ_ЛОГИН/bystrooptika`

---

## Часть C. Деплой на Vercel (публичная ссылка)

Vercel даёт ссылку вида `https://bystrooptika.vercel.app`, по которой сайт открывается в браузере у любого человека.

### 1. Регистрация и подключение GitHub

1. Откройте [vercel.com](https://vercel.com) → **Sign Up** → войдите через **GitHub**.
2. Разрешите Vercel доступ к репозиториям.
3. **Add New… → Project** → выберите репозиторий `bystrooptika` → **Import**.

### 2. Настройки сборки (обычно подставляются автоматически)

| Параметр        | Значение              |
|-----------------|-----------------------|
| Framework       | Next.js               |
| Build Command   | `npm run build`       |
| Output Directory| `.next` (по умолчанию)|
| Install Command | `npm install`         |

### 3. Переменные окружения (обязательно!)

В разделе **Environment Variables** добавьте переменные из `.env.example`:

| Переменная               | Обязательно | Пример / как получить                                      |
|--------------------------|-------------|------------------------------------------------------------|
| `DATABASE_URL`           | **да**      | См. раздел «База данных для продакшена» ниже               |
| `ADMIN_PASSWORD`         | **да**      | Длинный пароль для `/admin` (не `admin123`!)               |
| `ADMIN_SESSION_SECRET`   | **да**      | `openssl rand -hex 32` в терминале                         |
| `NEXT_PUBLIC_APP_URL`    | рекомендуется | `https://ваш-проект.vercel.app` (URL после первого деплоя) |
| `ORDER_WEBHOOK_URL`      | нет         | URL webhook для Google Sheets / Telegram (если нужен)      |

### 4. Деплой

Нажмите **Deploy**. Через 2–5 минут появится ссылка **Visit** — это и есть публичный URL сайта.

---

## База данных для продакшена (важно!)

Локально проект использует **SQLite** (`prisma/dev.db`). На Vercel файловая SQLite **не работает** — сервер без постоянного диска, каждый запрос может идти на другой инстанс.

**Нужна облачная PostgreSQL.** Варианты:

| Сервис          | Бесплатный тариф | Ссылка                          |
|-----------------|------------------|---------------------------------|
| Neon            | да               | [neon.tech](https://neon.tech)  |
| Vercel Postgres | да (лимиты)      | в панели Vercel → Storage       |
| Supabase        | да               | [supabase.com](https://supabase.com) |

### Шаги перехода на PostgreSQL

1. Создайте базу на Neon (или другом сервисе), скопируйте строку подключения:
   ```
   postgres://user:password@host/dbname?sslmode=require
   ```

2. В `prisma/schema.prisma` измените провайдер:
   ```prisma
   datasource db {
     provider = "postgresql"   // было: sqlite
     url      = env("DATABASE_URL")
   }
   ```

3. Локально (для проверки) и в Vercel задайте `DATABASE_URL` с postgres-строкой.

4. Примените схему к новой базе:
   ```bash
   npx prisma db push
   npm run db:seed    # если нужны начальные данные
   ```

5. Закоммитьте изменения `schema.prisma` и запушьте — Vercel пересоберёт сайт.

> **Совет:** пока тестируете, можно оставить SQLite локально (в `.env`) и PostgreSQL только на Vercel (в Environment Variables).

---

## Часть D. Автоматический деплой

После первой настройки Vercel **автодеплой уже включён**:

```
git add .
git commit -m "Описание изменений"
git push
```

→ Vercel видит push в GitHub → запускает сборку → обновляет сайт по той же ссылке.

### Где смотреть статус

- [vercel.com/dashboard](https://vercel.com/dashboard) → ваш проект → вкладка **Deployments**
- Зелёная галочка = сайт обновлён
- Красный крестик = ошибка сборки (нажмите на деплой, откройте **Build Logs**)

### Типичные ошибки

| Ошибка                         | Решение                                              |
|--------------------------------|------------------------------------------------------|
| `DATABASE_URL` не задан        | Добавьте переменную в Vercel → Settings → Environment Variables |
| Prisma client не найден        | Добавьте в `package.json`: `"postinstall": "prisma generate"` |
| SQLite на Vercel               | Перейдите на PostgreSQL (см. выше)                   |
| 401 на `/admin`                | Проверьте `ADMIN_PASSWORD` и `ADMIN_SESSION_SECRET`  |

---

## Краткая шпаргалка команд

```bash
# 1. Авторизация GitHub
gh auth login

# 2. Первый push
cd /Users/vasiapupkin/Projects/bystrooptika
git init
git add .
git commit -m "Первый коммит"
gh repo create bystrooptika --public --source=. --remote=origin --push

# 3. Дальнейшие обновления сайта
git add .
git commit -m "Описание"
git push
# → Vercel обновит сайт автоматически
```

**Публичная ссылка на сайт** — от Vercel (`https://….vercel.app`), не от GitHub.  
**GitHub** — хранилище кода и триггер для автодеплоя.

---

## Чеклист перед публикацией

- [ ] `.env` не в репозитории
- [ ] `ADMIN_PASSWORD` — длинный, уникальный
- [ ] `ADMIN_SESSION_SECRET` — сгенерирован (`openssl rand -hex 32`)
- [ ] `DATABASE_URL` на Vercel указывает на PostgreSQL, не на SQLite
- [ ] `NEXT_PUBLIC_APP_URL` = реальный URL Vercel
- [ ] Схема Prisma переключена на `postgresql` для продакшена
- [ ] Первый деплой на Vercel прошёл без ошибок
- [ ] `/admin/login` открывается и принимает пароль

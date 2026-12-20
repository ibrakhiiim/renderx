# RenderX — онлайн-магазин видеокарт

RenderX — сайт магазина видеокарт для геймеров, студий 3D и монтажа и компьютерных клубов в Казахстане. На сайте есть каталог видеокарт с фильтром по бренду, сортировкой по цене, поиском и избранным, страница «Сотрудничество» с формой заявки для бизнеса, страница вакансий с анкетой кандидата и тёмная/светлая тема. В финальном проекте у сайта появился сервер (Node.js + Express) и база данных (PostgreSQL): каталог загружается из базы, заявки с формы сохраняются в базу, а на странице `admin.html` менеджер ведёт заявки партнёров и отклики на вакансии по статусам, записывает продажи (история и выручка) и управляет каталогом: добавляет, редактирует, скрывает и удаляет видеокарты.

## 1. Команда и кто что делал

| Участник | Что сделал |
|---|---|
| _Имя Фамилия_ | _например: главная страница, каталог, сервер (server.js), маршруты /api/products_ |
| _Имя Фамилия_ | _например: страница «Сотрудничество», тема, форма, база данных (schema.sql, seed.sql), admin.html_ |

## 2. Исправления после Midterm 1 и Midterm 2 (Fixes)

| Feedback (что было не так) | Что мы изменили | Файл(ы) |
|---|---|---|
| _впишите замечание из фидбека_ | _что исправили_ | _файл_ |

<!-- Если в фидбеке ошибок не было, оставьте одну строку: | No mistakes in the Midterm feedback | — | — | -->

## 3. Как запустить на новом компьютере

Нужно установить:
- **Node.js** (LTS) — https://nodejs.org
- **PostgreSQL** (вместе с pgAdmin) — https://www.postgresql.org/download/

Шаги:

1. Скачать проект с GitHub и открыть папку проекта в терминале (в VS Code: Terminal → New Terminal).
2. Установить пакеты:
   ```
   npm install
   ```
3. Создать файл настроек: скопировать `.env.example` в `.env` и вписать свои данные PostgreSQL (порт и пароль пользователя `postgres`):
   ```
   copy .env.example .env      (Windows)
   cp .env.example .env        (macOS / Linux)
   ```
4. Создать базу, таблицы и 10 видеокарт одной командой:
   ```
   npm run db:setup
   ```
   Скрипт создаёт базу `renderx` (если её нет) и выполняет `database/schema.sql` и `database/seed.sql`.
   Внимание: повторный запуск удаляет все данные и создаёт их заново.
   (Можно и вручную: создать базу `renderx` в pgAdmin и выполнить оба файла в Query Tool.)
5. Запустить сервер:
   ```
   npm start
   ```
6. Открыть сайт: http://localhost:3000 и админку: http://localhost:3000/admin.html

## 4. API

Все маршруты отвечают JSON. POST-маршруты проверяют данные на сервере и при ошибке отвечают `400` с сообщением, например `{ "error": "Name is required" }`.

| Метод | Маршрут | Что делает | Ответ |
|---|---|---|---|
| GET | `/api/products` | возвращает видеокарты каталога (только активные); `?all=true` — все, включая скрытые (админка) | 200 + массив |
| POST | `/api/products` | добавляет видеокарту (админка) | 201 / 400 |
| PUT | `/api/products/:id` | изменяет видеокарту: редактирование, «скрыть / показать» (админка) | 200 / 400 / 404 |
| DELETE | `/api/products/:id` | удаляет видеокарту навсегда (админка) | 204 / 404 |
| POST | `/api/applications` | сохраняет заявку с формы «Сотрудничество» (статус `new`) | 201 / 400 |
| GET | `/api/applications` | возвращает все заявки (админка) | 200 + массив |
| PATCH | `/api/applications/:id` | меняет статус заявки (админка) | 200 / 400 / 404 |
| POST | `/api/job-applications` | сохраняет анкету с формы на странице «Вакансии» | 201 / 400 |
| GET | `/api/job-applications` | возвращает все отклики на вакансии (админка) | 200 + массив |
| PATCH | `/api/job-applications/:id` | меняет статус отклика (админка) | 200 / 400 / 404 |
| GET | `/api/sales` | история продаж, сумма каждой продажи (админка) | 200 + массив |
| POST | `/api/sales` | записывает продажу; название и цену берёт из `products` (админка) | 201 / 400 |
| DELETE | `/api/sales/:id` | удаляет ошибочную запись о продаже (админка) | 204 / 404 |

Статусы отклика на вакансию: `new` (Новый), `review` (На рассмотрении), `interview` (Собеседование), `hired` (Принят на работу), `rejected` (Отказ).

Статусы заявки партнёра: `new` (Новая) → `accepted` (Принята) → `processing` (В обработке) → `waiting` (Ожидается поставка) → `shipping` (Передана в доставку) → `done` (Выполнена), а также `cancelled` (Отменена).

Если база данных недоступна, сервер пишет подробную ошибку в терминал (`console.error`), а посетителю отвечает `500` и `{ "error": "Database error" }`.

## 5. Таблицы базы данных

**products** — видеокарты каталога

| Поле | Тип | Правила |
|---|---|---|
| id | SERIAL | PRIMARY KEY |
| name | VARCHAR(100) | NOT NULL |
| brand | VARCHAR(10) | NOT NULL, CHECK: NVIDIA / AMD / Intel |
| description | VARCHAR(200) | NOT NULL |
| price | INTEGER | NOT NULL, CHECK (price > 0), в тенге |
| image | VARCHAR(255) | NOT NULL, по умолчанию `img/gpu-default.svg` |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE; FALSE = скрыта из каталога |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() |

**applications** — заявки с формы «Сотрудничество»

| Поле | Тип | Правила |
|---|---|---|
| id | SERIAL | PRIMARY KEY |
| company | VARCHAR(100) | NOT NULL |
| name | VARCHAR(100) | NOT NULL |
| phone | VARCHAR(30) | NOT NULL |
| email | VARCHAR(100) | необязательное |
| business_type | VARCHAR(50) | NOT NULL |
| volume | INTEGER | NOT NULL, CHECK (volume BETWEEN 5 AND 500) |
| message | TEXT | необязательное |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'new', CHECK: один из 7 статусов |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW(); время последней смены статуса |

**job_applications** — отклики на вакансии

| Поле | Тип | Правила |
|---|---|---|
| id | SERIAL | PRIMARY KEY |
| vacancy | VARCHAR(50) | NOT NULL, CHECK: «Оператор колл-центра» / «Веб-дизайнер» |
| name | VARCHAR(100) | NOT NULL |
| phone | VARCHAR(30) | NOT NULL |
| resume_url | VARCHAR(500) | необязательное; если есть — CHECK: начинается с http |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'new', CHECK: один из 5 статусов |
| created_at, updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() |

**sales** — история продаж

| Поле | Тип | Правила |
|---|---|---|
| id | SERIAL | PRIMARY KEY |
| product_id | INTEGER | REFERENCES products(id) ON DELETE SET NULL |
| product_name | VARCHAR(100) | NOT NULL — название на момент продажи |
| price | INTEGER | NOT NULL, CHECK (price > 0) — цена за 1 шт. на момент продажи |
| quantity | INTEGER | NOT NULL, CHECK (quantity BETWEEN 1 AND 1000) |
| customer | VARCHAR(100) | NOT NULL |
| sold_at | DATE | NOT NULL, DEFAULT CURRENT_DATE |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() |

Связь: `sales.product_id` → `products.id`. Если видеокарту удалить, продажа остаётся в истории (product_id становится NULL, а название и цена сохранены в самой продаже).

Во всех запросах с данными посетителя используются плейсхолдеры `$1, $2 …` — данные не склеиваются с текстом SQL, поэтому SQL-инъекция невозможна. Пароль от базы хранится только в `.env`, который не попадает на GitHub (`.gitignore`).

## Структура проекта

```
├── public/              сайт (HTML, CSS, JS, картинки)
│   ├── admin.html       админ-панель (нет в меню)
│   └── js/
│       ├── catalog.js       загрузка каталога с сервера
│       ├── collaboration.js проверка и отправка формы сотрудничества
│       ├── job.js           окно с анкетой на вакансию
│       └── admin.js         заявки, отклики, продажи, управление каталогом
├── database/
│   ├── schema.sql       таблицы
│   ├── seed.sql         10 видеокарт и 6 продаж
│   └── setup.js         npm run db:setup
├── docs/presentation.pdf  слайды для защиты
├── server.js            Express-сервер, 13 маршрутов
├── db.js                подключение к PostgreSQL (pg Pool)
├── .env.example         пример настроек (без настоящего пароля)
└── package.json
```

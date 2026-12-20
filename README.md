# RenderX — онлайн-магазин видеокарт

Сайт магазина видеокарт для геймеров, студий и компьютерных клубов. Каталог загружается из базы данных, формы «Сотрудничество» и «Вакансии» сохраняют заявки в базу, а на странице `admin.html` можно смотреть заявки, менять их статус, вести продажи и управлять каталогом.

Технологии: HTML, CSS, JavaScript, Node.js + Express, PostgreSQL.

## Команда

| Участник | Что сделал |
|---|---|
| Majitov Ibrakhim | сервер (server.js), формы «Сотрудничество» и «Вакансии», админка, тема |
| Yerazamat Zhoshiyev | главная страница, каталог, база данных (schema.sql, seed.sql) |

## Исправления (Fixes)

| Feedback | Что изменили | Файл(ы) |
|---|---|---|
| No mistakes in the Midterm feedback | — | — |

## Как запустить

1. Установить Node.js и PostgreSQL.
2. `npm install`
3. Скопировать `.env.example` в `.env` и вписать свой пароль и порт PostgreSQL.
4. `npm run db:setup` — создаёт базу, таблицы и 10 видеокарт.
5. `npm start`
6. Открыть http://localhost:3000 (админка: http://localhost:3000/admin.html)

## API

| Метод | Маршрут | Что делает |
|---|---|---|
| GET | /api/products | все видеокарты |
| POST | /api/products | добавить видеокарту |
| PUT | /api/products/:id | изменить / скрыть видеокарту |
| DELETE | /api/products/:id | удалить видеокарту |
| POST | /api/applications | сохранить заявку на сотрудничество |
| GET | /api/applications | все заявки |
| PATCH | /api/applications/:id | изменить статус заявки |
| POST | /api/job-applications | сохранить анкету на вакансию |
| GET | /api/job-applications | все анкеты |
| PATCH | /api/job-applications/:id | изменить статус анкеты |
| GET | /api/sales | история продаж |
| POST | /api/sales | добавить продажу |
| DELETE | /api/sales/:id | удалить продажу |

## Таблицы

- **products** — id, name, brand, description, price, image, is_active, created_at
- **applications** — id, company, name, phone, email, business_type, volume, message, status, created_at, updated_at
- **job_applications** — id, vacancy, name, phone, resume_url, status, created_at, updated_at
- **sales** — id, product_id (→ products), product_name, price, quantity, customer, sold_at, created_at

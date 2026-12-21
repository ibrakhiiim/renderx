# RenderX — online graphics card store

A website of a graphics card store for gamers, studios and computer clubs. The catalog is loaded from the database, the "Partnership" and "Vacancies" forms save requests to the database, and the `admin.html` page lets you view requests, change their status, record sales and manage the catalog.

Tech stack: HTML, CSS, JavaScript, Node.js + Express, PostgreSQL.

## Team

| Member | What they did |
|---|---|
| Majitov Ibrakhim | server (server.js), "Partnership" and "Vacancies" forms, admin page, theme |
| Yerazamat Zhoshiyev | home page, catalog, database (schema.sql, seed.sql) |

## Fixes

| Feedback | What we changed | File(s) |
|---|---|---|
| No mistakes in the Midterm feedback | — | — |

## How to run

1. Install Node.js and PostgreSQL.
2. `npm install`
3. Copy `.env.example` to `.env` and put your PostgreSQL password and port there.
4. `npm run db:setup` — creates the database, the tables and 10 graphics cards.
5. `npm start`
6. Open http://localhost:3000 (admin page: http://localhost:3000/admin.html)

## API

| Method | Route | What it does |
|---|---|---|
| GET | /api/products | all graphics cards |
| POST | /api/products | add a graphics card |
| PUT | /api/products/:id | edit / hide a graphics card |
| DELETE | /api/products/:id | delete a graphics card |
| POST | /api/applications | save a partnership request |
| GET | /api/applications | all partnership requests |
| PATCH | /api/applications/:id | change request status |
| POST | /api/job-applications | save a job application |
| GET | /api/job-applications | all job applications |
| PATCH | /api/job-applications/:id | change job application status |
| GET | /api/sales | sales history |
| POST | /api/sales | add a sale |
| DELETE | /api/sales/:id | delete a sale |

## Tables

- **products** — id, name, brand, description, price, image, is_active, created_at
- **applications** — id, company, name, phone, email, business_type, volume, message, status, created_at, updated_at
- **job_applications** — id, vacancy, name, phone, resume_url, status, created_at, updated_at
- **sales** — id, product_id (→ products), product_name, price, quantity, customer, sold_at, created_at

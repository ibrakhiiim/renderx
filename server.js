require("dotenv").config(); // ПЕРВАЯ строка: читаем настройки из .env

const express = require("express");
const pool = require("./db");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const BRANDS = ["NVIDIA", "AMD", "Intel"];
const BUSINESS_TYPES = ["Компьютерный клуб", "Студия 3D и монтажа", "Сборщик ПК", "IT-компания", "Другое"];
// Статусы заявки (в базе хранится код, в админке показываем русское название)
const STATUSES = ["new", "accepted", "processing", "waiting", "shipping", "done", "cancelled"];
// Вакансии и статусы откликов на них
const VACANCIES = ["Оператор колл-центра", "Веб-дизайнер"];
const JOB_STATUSES = ["new", "review", "interview", "hired", "rejected"];

app.use(express.json());           // без этого req.body будет undefined
app.use(express.static("public")); // отдаём сайт: http://localhost:3000

// Берём строку из req.body и убираем пробелы по краям.
// Если пришла не строка (число, null, ничего) — получаем "".
function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

// id из адреса (/api/products/5) — должен быть целым положительным числом
function readId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// ---------- Проверка данных на сервере (второй раз, после браузера) ----------

function checkProduct(body = {}) {
  const name = text(body.name);
  const description = text(body.description);
  const price = Number(body.price);

  if (name.length < 2 || name.length > 100) return "Name is required (2–100 characters)";
  if (!BRANDS.includes(body.brand)) return "Brand must be NVIDIA, AMD or Intel";
  if (description.length < 5 || description.length > 200) return "Description is required (5–200 characters)";
  if (!Number.isInteger(price) || price <= 0) return "Price must be a positive whole number";
  if (text(body.image).length > 255) return "Image path is too long";
  if (body.is_active !== undefined && typeof body.is_active !== "boolean") return "is_active must be true or false";
  return "";
}

function checkApplication(body = {}) {
  const email = text(body.email);
  const volume = Number(body.volume);

  if (text(body.company).length < 2) return "Company name is required";
  if (text(body.name).length < 2) return "Name is required";
  if (text(body.phone).replace(/\D/g, "").length !== 11) return "Phone must have 11 digits";
  if (email !== "" && (email.split("@").length !== 2 || !email.includes("."))) return "Email is not valid";
  if (!BUSINESS_TYPES.includes(body.business_type)) return "Business type is required";
  if (!Number.isInteger(volume) || volume < 5 || volume > 500) return "Volume must be from 5 to 500";
  if (text(body.message).length > 1000) return "Message is too long (max 1000 characters)";
  return "";
}

function checkJobApplication(body = {}) {
  const resumeUrl = text(body.resume_url);

  if (!VACANCIES.includes(body.vacancy)) return "Vacancy is required";
  if (text(body.name).length < 2) return "Name is required";
  if (text(body.phone).replace(/\D/g, "").length !== 11) return "Phone must have 11 digits";
  // Резюме необязательное, но если ссылку прислали — она должна быть настоящей
  if (resumeUrl !== "" && (!/^https?:\/\/\S+\.\S+$/.test(resumeUrl) || resumeUrl.length > 500)) {
    return "Resume link must start with http:// or https://";
  }
  return "";
}

function checkSale(body = {}) {
  const productId = Number(body.product_id);
  const quantity = Number(body.quantity);
  const customer = text(body.customer);
  const soldAt = text(body.sold_at);

  if (!Number.isInteger(productId) || productId <= 0) return "Product is required";
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) return "Quantity must be from 1 to 1000";
  if (customer.length < 2 || customer.length > 100) return "Customer is required (2–100 characters)";
  if (soldAt !== "" && (!/^\d{4}-\d{2}-\d{2}$/.test(soldAt) || Number.isNaN(Date.parse(soldAt)))) {
    return "Date must be YYYY-MM-DD";
  }
  return "";
}

// ================= ВИДЕОКАРТЫ =================

// 1. GET /api/products — видеокарты для каталога (только активные)
//    GET /api/products?all=true — все, включая скрытые (для админки)
app.get("/api/products", async (req, res) => {
  try {
    const sql = req.query.all === "true"
      ? "SELECT * FROM products ORDER BY id"
      : "SELECT * FROM products WHERE is_active = TRUE ORDER BY id";
    const result = await pool.query(sql);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 2. POST /api/products — добавить видеокарту (админка)
app.post("/api/products", async (req, res) => {
  const error = checkProduct(req.body);
  if (error) return res.status(400).json({ error });

  const image = text(req.body.image) || "img/gpu-default.svg";

  try {
    const result = await pool.query(
      "INSERT INTO products (name, brand, description, price, image) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [text(req.body.name), req.body.brand, text(req.body.description), Number(req.body.price), image]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 3. PUT /api/products/:id — изменить видеокарту целиком (редактирование, скрыть/показать)
app.put("/api/products/:id", async (req, res) => {
  const id = readId(req);
  if (!id) return res.status(404).json({ error: "Product not found" });

  const error = checkProduct(req.body);
  if (error) return res.status(400).json({ error });

  const image = text(req.body.image) || "img/gpu-default.svg";
  const isActive = req.body.is_active !== false; // если не прислали — карта активна

  try {
    const result = await pool.query(
      `UPDATE products
       SET name = $1, brand = $2, description = $3, price = $4, image = $5, is_active = $6
       WHERE id = $7 RETURNING *`,
      [text(req.body.name), req.body.brand, text(req.body.description), Number(req.body.price), image, isActive, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Product not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 4. DELETE /api/products/:id — удалить видеокарту навсегда (админка)
app.delete("/api/products/:id", async (req, res) => {
  const id = readId(req);
  if (!id) return res.status(404).json({ error: "Product not found" });

  try {
    const result = await pool.query("DELETE FROM products WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Product not found" });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// ================= ЗАЯВКИ =================

// 5. POST /api/applications — заявка с формы «Сотрудничество» (статус сразу 'new')
app.post("/api/applications", async (req, res) => {
  const error = checkApplication(req.body);
  if (error) return res.status(400).json({ error });

  const email = text(req.body.email) || null;     // email необязательный
  const message = text(req.body.message) || null; // комментарий тоже

  try {
    const result = await pool.query(
      `INSERT INTO applications (company, name, phone, email, business_type, volume, message)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [text(req.body.company), text(req.body.name), text(req.body.phone), email,
        req.body.business_type, Number(req.body.volume), message]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 6. GET /api/applications — все заявки (админка)
app.get("/api/applications", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM applications ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 7. PATCH /api/applications/:id — поменять статус заявки (админка)
app.patch("/api/applications/:id", async (req, res) => {
  const id = readId(req);
  if (!id) return res.status(404).json({ error: "Application not found" });

  const status = req.body ? req.body.status : undefined;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: "Unknown status" });

  try {
    const result = await pool.query(
      "UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Application not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// ================= ОТКЛИКИ НА ВАКАНСИИ =================

// 8. POST /api/job-applications — отклик с формы на странице «Вакансии»
app.post("/api/job-applications", async (req, res) => {
  const error = checkJobApplication(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const result = await pool.query(
      "INSERT INTO job_applications (vacancy, name, phone, resume_url) VALUES ($1, $2, $3, $4) RETURNING *",
      [req.body.vacancy, text(req.body.name), text(req.body.phone), text(req.body.resume_url) || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 9. GET /api/job-applications — все отклики (админка)
app.get("/api/job-applications", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM job_applications ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 10. PATCH /api/job-applications/:id — поменять статус отклика (админка)
app.patch("/api/job-applications/:id", async (req, res) => {
  const id = readId(req);
  if (!id) return res.status(404).json({ error: "Job application not found" });

  const status = req.body ? req.body.status : undefined;
  if (!JOB_STATUSES.includes(status)) return res.status(400).json({ error: "Unknown status" });

  try {
    const result = await pool.query(
      "UPDATE job_applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Job application not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// ================= ПРОДАЖИ =================

// Колонки продажи для ответа: дата — строкой YYYY-MM-DD, сумма = цена × количество
const SALE_COLUMNS = `id, product_id, product_name, price, quantity, price * quantity AS total,
  customer, to_char(sold_at, 'YYYY-MM-DD') AS sold_at, created_at`;

// 11. GET /api/sales — история продаж, новые сверху (админка)
app.get("/api/sales", async (req, res) => {
  try {
    const result = await pool.query(`SELECT ${SALE_COLUMNS} FROM sales ORDER BY sold_at DESC, id DESC`);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 12. POST /api/sales — записать продажу (админка).
// Название и цену берём из таблицы products, а не от браузера.
app.post("/api/sales", async (req, res) => {
  const error = checkSale(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const found = await pool.query("SELECT name, price FROM products WHERE id = $1", [Number(req.body.product_id)]);
    if (found.rowCount === 0) return res.status(400).json({ error: "Product not found" });
    const product = found.rows[0];

    const result = await pool.query(
      `INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE))
       RETURNING ${SALE_COLUMNS}`,
      [Number(req.body.product_id), product.name, product.price, Number(req.body.quantity),
        text(req.body.customer), text(req.body.sold_at) || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// 13. DELETE /api/sales/:id — удалить ошибочную запись о продаже (админка)
app.delete("/api/sales/:id", async (req, res) => {
  const id = readId(req);
  if (!id) return res.status(404).json({ error: "Sale not found" });

  try {
    const result = await pool.query("DELETE FROM sales WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Sale not found" });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// Ошибки, которые не поймали маршруты (например, в запросе сломанный JSON).
// Посетителю — короткий JSON, подробности — в терминал.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON" });
  }
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => {
  console.log(`RenderX server: http://localhost:${PORT}`);
  console.log(`Admin page:     http://localhost:${PORT}/admin.html`);
});

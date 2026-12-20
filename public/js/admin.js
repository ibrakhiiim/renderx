// Final project: админ-панель.
// 1) Заявки партнёров: список, фильтр, статус   — GET / PATCH /api/applications
// 2) Отклики на вакансии: список, фильтр, статус — GET / PATCH /api/job-applications
// 3) Продажи: запись продажи, история, выручка  — GET / POST / DELETE /api/sales
// 4) Видеокарты: добавить, изменить, скрыть, удалить — /api/products
// Данные посетителей выводим только через textContent — без innerHTML.

// Статусы: код в базе → название в админке
const APP_STATUS_LABELS = {
  new: "Новая",
  accepted: "Принята",
  processing: "В обработке",
  waiting: "Ожидается поставка",
  shipping: "Передана в доставку",
  done: "Выполнена",
  cancelled: "Отменена",
};

const JOB_STATUS_LABELS = {
  new: "Новый",
  review: "На рассмотрении",
  interview: "Собеседование",
  hired: "Принят на работу",
  rejected: "Отказ",
};

let applications = [];    // заявки партнёров
let jobApplications = []; // отклики на вакансии
let sales = [];           // продажи
let products = [];        // все видеокарты (и скрытые тоже)
let editingId = null;     // id видеокарты, которую редактируем (null = добавляем новую)

// ================= ОБЩИЕ ФУНКЦИИ =================

function formatPrice(price) {
  return Number(price).toLocaleString("ru-RU") + " ₸";
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
}

// "2026-12-20" → "20.12.2026"
function formatDay(value) {
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
}

// Сегодняшняя дата в формате YYYY-MM-DD (для поля type="date")
function today() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function showMessage(element, text, isError) {
  element.textContent = text;
  element.classList.toggle("is-error", isError);
}

function errorText(error) {
  return error.message === "Failed to fetch" ? "Сервер не отвечает." : error.message;
}

// Ответ сервера с ошибкой → текст ошибки
async function readError(response, fallback) {
  try {
    const result = await response.json();
    return result.error || fallback;
  } catch {
    return fallback;
  }
}

// Строка таблицы из списка значений (каждое — текст или готовый элемент)
function createRow(values) {
  const row = document.createElement("tr");
  values.forEach((value) => {
    const cell = document.createElement("td");
    if (value instanceof Node) {
      cell.append(value);
    } else {
      cell.textContent = value;
    }
    row.append(cell);
  });
  return row;
}

// Выпадающий список статусов. onChange(новыйСтатус) должен вернуть Promise.
function createStatusSelect(labels, item, onChange) {
  const select = document.createElement("select");
  select.className = "status-select";
  select.dataset.status = item.status; // по нему CSS красит select в цвет статуса
  select.setAttribute("aria-label", "Статус №" + item.id);

  Object.keys(labels).forEach((code) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = labels[code];
    select.append(option);
  });
  select.value = item.status;

  select.addEventListener("change", async () => {
    select.disabled = true;
    try {
      await onChange(select.value);
    } catch (error) {
      select.value = item.status; // не получилось — возвращаем старый статус
      alert(errorText(error));
    } finally {
      select.disabled = false;
    }
  });
  return select;
}

// PATCH-запрос смены статуса; возвращает обновлённую запись
async function patchStatus(url, status) {
  const response = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    throw new Error(await readError(response, "Не удалось сменить статус."));
  }
  return response.json();
}

// Показать таблицу или текст «пусто / ошибка» вместо неё
function toggleTable(table, statusEl, text) {
  if (text) {
    table.hidden = true;
    statusEl.hidden = false;
    showMessage(statusEl, text, false);
  } else {
    table.hidden = false;
    statusEl.hidden = true;
  }
}

// ================= 1. ЗАЯВКИ ПАРТНЁРОВ =================

const appsStatus = document.querySelector("#apps-status");
const appsTable = document.querySelector("#apps-table");
const appsBody = document.querySelector("#apps-body");
const appsFilter = document.querySelector("#apps-filter");

function renderApplications() {
  const filter = appsFilter.value;
  const visible = filter === "all" ? applications : applications.filter((app) => app.status === filter);

  appsBody.replaceChildren();
  visible.forEach((app) => {
    const select = createStatusSelect(APP_STATUS_LABELS, app, async (status) => {
      const updated = await patchStatus(`/api/applications/${app.id}`, status);
      app.status = updated.status;
      renderApplications();
    });
    appsBody.append(createRow([
      app.id, select, formatDateTime(app.created_at), app.company, app.name, app.phone,
      app.email || "—", app.business_type, app.volume + " шт.", app.message || "—",
    ]));
  });

  if (applications.length === 0) {
    toggleTable(appsTable, appsStatus, "Заявок пока нет.");
  } else if (visible.length === 0) {
    toggleTable(appsTable, appsStatus, "Нет заявок с таким статусом.");
  } else {
    toggleTable(appsTable, appsStatus, "");
  }
}

async function loadApplications() {
  showMessage(appsStatus, "Загрузка…", false);
  appsStatus.hidden = false;
  try {
    const response = await fetch("/api/applications");
    if (!response.ok) throw new Error("Status " + response.status);
    applications = await response.json();
    renderApplications();
  } catch (error) {
    appsTable.hidden = true;
    showMessage(appsStatus, "Не удалось загрузить заявки. Сервер не отвечает.", true);
  }
}

// ================= 2. ОТКЛИКИ НА ВАКАНСИИ =================

const jobsStatus = document.querySelector("#jobs-status");
const jobsTable = document.querySelector("#jobs-table");
const jobsBody = document.querySelector("#jobs-body");
const jobsFilter = document.querySelector("#jobs-filter");

function createResumeLink(url) {
  if (!url) {
    return "—"; // резюме не приложили
  }
  // Сервер принимает только ссылки http:// и https://, но проверяем ещё раз
  if (!/^https?:\/\//.test(url)) {
    return url;
  }
  const link = document.createElement("a");
  link.className = "admin-link";
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Открыть резюме ↗";
  return link;
}

function renderJobApplications() {
  const filter = jobsFilter.value;
  const visible = filter === "all" ? jobApplications : jobApplications.filter((job) => job.status === filter);

  jobsBody.replaceChildren();
  visible.forEach((job) => {
    const select = createStatusSelect(JOB_STATUS_LABELS, job, async (status) => {
      const updated = await patchStatus(`/api/job-applications/${job.id}`, status);
      job.status = updated.status;
      renderJobApplications();
    });
    jobsBody.append(createRow([
      job.id, select, formatDateTime(job.created_at), job.vacancy, job.name, job.phone,
      createResumeLink(job.resume_url),
    ]));
  });

  if (jobApplications.length === 0) {
    toggleTable(jobsTable, jobsStatus, "Откликов пока нет.");
  } else if (visible.length === 0) {
    toggleTable(jobsTable, jobsStatus, "Нет откликов с таким статусом.");
  } else {
    toggleTable(jobsTable, jobsStatus, "");
  }
}

async function loadJobApplications() {
  showMessage(jobsStatus, "Загрузка…", false);
  jobsStatus.hidden = false;
  try {
    const response = await fetch("/api/job-applications");
    if (!response.ok) throw new Error("Status " + response.status);
    jobApplications = await response.json();
    renderJobApplications();
  } catch (error) {
    jobsTable.hidden = true;
    showMessage(jobsStatus, "Не удалось загрузить отклики. Сервер не отвечает.", true);
  }
}

// ================= 3. ПРОДАЖИ =================

const salesStatus = document.querySelector("#sales-status");
const salesTable = document.querySelector("#sales-table");
const salesBody = document.querySelector("#sales-body");
const salesRevenue = document.querySelector("#sales-revenue");
const salesCount = document.querySelector("#sales-count");
const salesNumber = document.querySelector("#sales-number");

const saleForm = document.querySelector("#sale-form");
const saleProduct = document.querySelector("#s-product");
const saleSubmit = document.querySelector("#sale-submit");
const saleMessage = document.querySelector("#sale-message");
const salePreview = document.querySelector("#sale-preview");

function renderSales() {
  // Итоги: выручка, сколько штук продано, сколько продаж
  const revenue = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const pieces = sales.reduce((sum, sale) => sum + sale.quantity, 0);
  salesRevenue.textContent = formatPrice(revenue);
  salesCount.textContent = pieces + " шт.";
  salesNumber.textContent = sales.length;

  salesBody.replaceChildren();
  sales.forEach((sale) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-btn admin-btn-small admin-btn-danger";
    button.textContent = "Удалить";
    button.addEventListener("click", () => deleteSale(sale));

    salesBody.append(createRow([
      formatDay(sale.sold_at), sale.product_name, sale.customer,
      formatPrice(sale.price), sale.quantity + " шт.", formatPrice(sale.total), button,
    ]));
  });

  toggleTable(salesTable, salesStatus, sales.length === 0 ? "Продаж пока нет." : "");
}

async function loadSales() {
  showMessage(salesStatus, "Загрузка…", false);
  salesStatus.hidden = false;
  try {
    const response = await fetch("/api/sales");
    if (!response.ok) throw new Error("Status " + response.status);
    sales = await response.json();
    renderSales();
  } catch (error) {
    salesTable.hidden = true;
    showMessage(salesStatus, "Не удалось загрузить продажи. Сервер не отвечает.", true);
  }
}

async function deleteSale(sale) {
  if (!confirm(`Удалить запись о продаже «${sale.product_name}» (${formatDay(sale.sold_at)})?`)) {
    return;
  }
  try {
    const response = await fetch(`/api/sales/${sale.id}`, { method: "DELETE" });
    if (response.status !== 204) {
      throw new Error(await readError(response, "Не удалось удалить продажу."));
    }
    sales = sales.filter((s) => s.id !== sale.id);
    renderSales();
  } catch (error) {
    alert(errorText(error));
  }
}

// Список видеокарт в форме продажи (берём из products)
function fillSaleProducts() {
  const selected = saleProduct.value;
  saleProduct.replaceChildren();

  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = "Выберите";
  saleProduct.append(empty);

  products.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = `${product.name} — ${formatPrice(product.price)}${product.is_active ? "" : " (скрыта)"}`;
    saleProduct.append(option);
  });

  saleProduct.value = selected; // если выбранную удалили, станет «Выберите»
  updateSalePreview();
}

// Подсказка «3 × 189 000 ₸ = 567 000 ₸» под формой
function updateSalePreview() {
  const product = products.find((p) => p.id === Number(saleProduct.value));
  const quantity = Number(saleForm.elements.quantity.value);
  if (product && Number.isInteger(quantity) && quantity > 0) {
    salePreview.textContent = `Сумма: ${quantity} × ${formatPrice(product.price)} = ${formatPrice(product.price * quantity)}`;
  } else {
    salePreview.textContent = "";
  }
}

function checkSaleForm(data) {
  if (!data.product_id) return "Выберите видеокарту.";
  if (!Number.isInteger(data.quantity) || data.quantity < 1 || data.quantity > 1000) return "Количество — от 1 до 1000.";
  if (data.customer.length < 2) return "Введите покупателя (минимум 2 символа).";
  if (data.sold_at === "") return "Выберите дату продажи.";
  return "";
}

saleForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const data = {
    product_id: Number(saleProduct.value),
    quantity: Number(saleForm.elements.quantity.value),
    customer: saleForm.elements.customer.value.trim(),
    sold_at: saleForm.elements.sold_at.value,
  };

  const error = checkSaleForm(data);
  if (error) {
    showMessage(saleMessage, error, true);
    return;
  }

  saleSubmit.disabled = true;
  try {
    const response = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(await readError(response, "Не удалось записать продажу."));
    }
    const created = await response.json();
    showMessage(saleMessage, `Продажа записана: ${created.product_name}, ${created.quantity} шт. на ${formatPrice(created.total)}.`, false);
    saleForm.reset();
    saleForm.elements.sold_at.value = today();
    updateSalePreview();
    await loadSales(); // перечитываем историю, чтобы порядок по дате был правильным
  } catch (err) {
    showMessage(saleMessage, errorText(err), true);
  } finally {
    saleSubmit.disabled = false;
  }
});

saleProduct.addEventListener("change", updateSalePreview);
saleForm.elements.quantity.addEventListener("input", updateSalePreview);

// ================= 4. ВИДЕОКАРТЫ =================

const formTitle = document.querySelector("#form-title");
const productForm = document.querySelector("#product-form");
const productSubmit = document.querySelector("#product-submit");
const productCancel = document.querySelector("#product-cancel");
const productMessage = document.querySelector("#product-message");
const productsStatus = document.querySelector("#products-status");
const productsList = document.querySelector("#products-list");

function createButton(text, extraClass, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "admin-btn admin-btn-small " + extraClass;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function createProductItem(product) {
  const item = document.createElement("li");
  item.className = "admin-item";
  item.classList.toggle("is-inactive", !product.is_active);

  const img = document.createElement("img");
  img.className = "admin-item-img";
  img.src = product.image;
  img.alt = "";

  const info = document.createElement("div");
  info.className = "admin-item-info";

  const name = document.createElement("p");
  name.className = "admin-item-name";
  name.textContent = product.name;

  if (!product.is_active) {
    const badge = document.createElement("span");
    badge.className = "admin-badge";
    badge.textContent = "Скрыта";
    name.append(" ", badge);
  }

  const details = document.createElement("p");
  details.className = "admin-item-details";
  details.textContent = `${product.brand} · ${formatPrice(product.price)} · id ${product.id}`;

  info.append(name, details);

  const buttons = document.createElement("div");
  buttons.className = "admin-item-buttons";
  buttons.append(
    createButton("Изменить", "admin-btn-outline", () => startEdit(product)),
    createButton(product.is_active ? "Скрыть" : "Показать", "admin-btn-outline", () => toggleActive(product)),
    createButton("Удалить", "admin-btn-danger", () => deleteProduct(product))
  );

  item.append(img, info, buttons);
  return item;
}

function renderProducts() {
  productsList.replaceChildren();
  products.forEach((product) => productsList.append(createProductItem(product)));

  if (products.length === 0) {
    productsStatus.hidden = false;
    showMessage(productsStatus, "В каталоге нет видеокарт. Добавьте первую через форму выше.", false);
  } else {
    productsStatus.hidden = true;
  }
  fillSaleProducts(); // список в форме продажи тоже обновляем
}

async function loadProducts() {
  showMessage(productsStatus, "Загрузка…", false);
  productsStatus.hidden = false;
  try {
    const response = await fetch("/api/products?all=true"); // вместе со скрытыми
    if (!response.ok) throw new Error("Status " + response.status);
    products = await response.json();
    renderProducts();
  } catch (error) {
    showMessage(productsStatus, "Не удалось загрузить каталог. Сервер не отвечает.", true);
  }
}

// PUT /api/products/:id — отправляем видеокарту целиком
async function saveProduct(id, data) {
  const response = await fetch(`/api/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(await readError(response, "Не удалось сохранить видеокарту."));
  }
  return response.json();
}

function replaceProduct(updated) {
  products = products.map((product) => (product.id === updated.id ? updated : product));
  renderProducts();
}

async function toggleActive(product) {
  try {
    const updated = await saveProduct(product.id, { ...product, is_active: !product.is_active });
    replaceProduct(updated);
  } catch (error) {
    alert(errorText(error));
  }
}

async function deleteProduct(product) {
  if (!confirm(`Удалить «${product.name}» навсегда? Если нужно только убрать из каталога — нажмите «Скрыть». История продаж сохранится.`)) {
    return;
  }
  try {
    const response = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
    if (response.status !== 204) {
      throw new Error(await readError(response, "Не удалось удалить видеокарту."));
    }
    products = products.filter((p) => p.id !== product.id);
    if (editingId === product.id) {
      stopEdit();
    }
    renderProducts();
  } catch (error) {
    alert(errorText(error));
  }
}

function startEdit(product) {
  editingId = product.id;
  productForm.elements.name.value = product.name;
  productForm.elements.brand.value = product.brand;
  productForm.elements.description.value = product.description;
  productForm.elements.price.value = product.price;
  productForm.elements.image.value = product.image;

  formTitle.textContent = `Изменить видеокарту (id ${product.id})`;
  productSubmit.textContent = "Сохранить изменения";
  productCancel.hidden = false;
  showMessage(productMessage, "", false);

  productForm.scrollIntoView({ behavior: "smooth", block: "center" });
  productForm.elements.name.focus({ preventScroll: true });
}

function stopEdit() {
  editingId = null;
  productForm.reset();
  formTitle.textContent = "Добавить видеокарту";
  productSubmit.textContent = "Добавить в каталог";
  productCancel.hidden = true;
}

function checkProductForm(data) {
  if (data.name.length < 2) return "Введите название (минимум 2 символа).";
  if (data.brand === "") return "Выберите бренд.";
  if (data.description.length < 5) return "Введите описание (минимум 5 символов).";
  if (!Number.isInteger(data.price) || data.price <= 0) return "Цена должна быть целым положительным числом.";
  return "";
}

productForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const data = {
    name: productForm.elements.name.value.trim(),
    brand: productForm.elements.brand.value,
    description: productForm.elements.description.value.trim(),
    price: Number(productForm.elements.price.value),
    image: productForm.elements.image.value,
  };

  const error = checkProductForm(data);
  if (error) {
    showMessage(productMessage, error, true);
    return;
  }

  productSubmit.disabled = true;
  try {
    if (editingId === null) {
      // Новая видеокарта: POST /api/products
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error(await readError(response, "Не удалось добавить видеокарту."));
      }
      const created = await response.json();
      products.push(created);
      renderProducts();
      productForm.reset();
      showMessage(productMessage, `«${created.name}» добавлена в каталог (id ${created.id}).`, false);
    } else {
      // Редактирование: PUT /api/products/:id (скрыта/активна — не меняем)
      const current = products.find((product) => product.id === editingId);
      const updated = await saveProduct(editingId, { ...data, is_active: current ? current.is_active : true });
      replaceProduct(updated);
      stopEdit();
      showMessage(productMessage, `«${updated.name}» сохранена.`, false);
    }
  } catch (err) {
    showMessage(productMessage, errorText(err), true);
  } finally {
    productSubmit.disabled = false;
  }
});

productCancel.addEventListener("click", () => {
  stopEdit();
  showMessage(productMessage, "", false);
});

// ================= ЗАПУСК =================

document.querySelector("#apps-refresh").addEventListener("click", loadApplications);
document.querySelector("#jobs-refresh").addEventListener("click", loadJobApplications);
appsFilter.addEventListener("change", renderApplications);
jobsFilter.addEventListener("change", renderJobApplications);
saleForm.elements.sold_at.value = today();

loadApplications();
loadJobApplications();
loadSales();
loadProducts();

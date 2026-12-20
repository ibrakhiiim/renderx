const APP_STATUSES = {
  new: "Новая",
  accepted: "Принята",
  processing: "В обработке",
  waiting: "Ожидается поставка",
  shipping: "Передана в доставку",
  done: "Выполнена",
  cancelled: "Отменена",
};

const JOB_STATUSES = {
  new: "Новый",
  review: "На рассмотрении",
  interview: "Собеседование",
  hired: "Принят на работу",
  rejected: "Отказ",
};

let products = [];
let sales = [];
let editingId = null;

function formatPrice(price) {
  return Number(price).toLocaleString("ru-RU") + " ₸";
}

function formatDate(value) {
  return new Date(value).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
}

function formatDay(value) {
  return value.split("-").reverse().join(".");
}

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

async function api(url, method = "GET", data) {
  const options = { method };
  if (data) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  if (response.status === 204) {
    return null;
  }
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "Ошибка сервера");
  }
  return result;
}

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

function createButton(text, extraClass, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "admin-btn admin-btn-small " + extraClass;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function createStatusSelect(labels, item, url, onSaved) {
  const select = document.createElement("select");
  select.className = "status-select";
  select.dataset.status = item.status;
  select.setAttribute("aria-label", "Статус №" + item.id);

  for (const code in labels) {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = labels[code];
    select.append(option);
  }
  select.value = item.status;

  select.addEventListener("change", async () => {
    try {
      const updated = await api(`${url}/${item.id}`, "PATCH", { status: select.value });
      item.status = updated.status;
      onSaved();
    } catch (error) {
      select.value = item.status;
      alert(errorText(error));
    }
  });
  return select;
}

function createResumeLink(url) {
  if (!url || !/^https?:\/\//.test(url)) {
    return url || "—";
  }
  const link = document.createElement("a");
  link.className = "admin-link";
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Открыть резюме ↗";
  return link;
}

function setupStatusTable(prefix, url, labels, getColumns) {
  const table = document.querySelector(`#${prefix}-table`);
  const body = document.querySelector(`#${prefix}-body`);
  const statusText = document.querySelector(`#${prefix}-status`);
  const filter = document.querySelector(`#${prefix}-filter`);
  let items = [];

  function render() {
    const visible = filter.value === "all" ? items : items.filter((item) => item.status === filter.value);
    body.replaceChildren();
    visible.forEach((item) => {
      const select = createStatusSelect(labels, item, url, render);
      body.append(createRow([item.id, select, formatDate(item.created_at), ...getColumns(item)]));
    });
    table.hidden = visible.length === 0;
    statusText.hidden = visible.length > 0;
    showMessage(statusText, items.length === 0 ? "Пока пусто." : "Нет записей с таким статусом.", false);
  }

  async function load() {
    statusText.hidden = false;
    showMessage(statusText, "Загрузка…", false);
    try {
      items = await api(url);
      render();
    } catch (error) {
      table.hidden = true;
      showMessage(statusText, errorText(error), true);
    }
  }

  filter.addEventListener("change", render);
  document.querySelector(`#${prefix}-refresh`).addEventListener("click", load);
  load();
}

setupStatusTable("apps", "/api/applications", APP_STATUSES, (app) => [
  app.company, app.name, app.phone, app.email || "—", app.business_type, app.volume + " шт.", app.message || "—",
]);

setupStatusTable("jobs", "/api/job-applications", JOB_STATUSES, (job) => [
  job.vacancy, job.name, job.phone, createResumeLink(job.resume_url),
]);

const saleForm = document.querySelector("#sale-form");
const saleProduct = document.querySelector("#s-product");
const saleMessage = document.querySelector("#sale-message");
const salePreview = document.querySelector("#sale-preview");
const salesStatus = document.querySelector("#sales-status");

function renderSales() {
  const revenue = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const pieces = sales.reduce((sum, sale) => sum + sale.quantity, 0);
  document.querySelector("#sales-revenue").textContent = formatPrice(revenue);
  document.querySelector("#sales-count").textContent = pieces + " шт.";
  document.querySelector("#sales-number").textContent = sales.length;

  const body = document.querySelector("#sales-body");
  body.replaceChildren();
  sales.forEach((sale) => {
    body.append(createRow([
      formatDay(sale.sold_at), sale.product_name, sale.customer, formatPrice(sale.price),
      sale.quantity + " шт.", formatPrice(sale.total),
      createButton("Удалить", "admin-btn-danger", () => deleteSale(sale)),
    ]));
  });

  document.querySelector("#sales-table").hidden = sales.length === 0;
  salesStatus.hidden = sales.length > 0;
  showMessage(salesStatus, "Продаж пока нет.", false);
}

async function loadSales() {
  try {
    sales = await api("/api/sales");
    renderSales();
  } catch (error) {
    showMessage(salesStatus, errorText(error), true);
  }
}

async function deleteSale(sale) {
  if (!confirm(`Удалить продажу «${sale.product_name}» от ${formatDay(sale.sold_at)}?`)) {
    return;
  }
  try {
    await api(`/api/sales/${sale.id}`, "DELETE");
    sales = sales.filter((s) => s.id !== sale.id);
    renderSales();
  } catch (error) {
    alert(errorText(error));
  }
}

function fillSaleProducts() {
  const selected = saleProduct.value;
  saleProduct.replaceChildren(new Option("Выберите", ""));
  products.forEach((product) => {
    const hidden = product.is_active ? "" : " (скрыта)";
    saleProduct.append(new Option(`${product.name} — ${formatPrice(product.price)}${hidden}`, product.id));
  });
  saleProduct.value = selected;
  updateSalePreview();
}

function updateSalePreview() {
  const product = products.find((p) => p.id === Number(saleProduct.value));
  const quantity = Number(saleForm.elements.quantity.value);
  salePreview.textContent = product && quantity > 0
    ? `Сумма: ${quantity} × ${formatPrice(product.price)} = ${formatPrice(product.price * quantity)}`
    : "";
}

saleForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {
    product_id: Number(saleProduct.value),
    quantity: Number(saleForm.elements.quantity.value),
    customer: saleForm.elements.customer.value.trim(),
    sold_at: saleForm.elements.sold_at.value,
  };

  let error = "";
  if (!data.product_id) error = "Выберите видеокарту.";
  else if (!Number.isInteger(data.quantity) || data.quantity < 1 || data.quantity > 1000) error = "Количество — от 1 до 1000.";
  else if (data.customer.length < 2) error = "Введите покупателя (минимум 2 символа).";
  else if (data.sold_at === "") error = "Выберите дату продажи.";
  if (error) {
    showMessage(saleMessage, error, true);
    return;
  }

  try {
    const created = await api("/api/sales", "POST", data);
    showMessage(saleMessage, `Продажа записана: ${created.product_name}, ${created.quantity} шт. на ${formatPrice(created.total)}.`, false);
    saleForm.reset();
    saleForm.elements.sold_at.value = today();
    updateSalePreview();
    loadSales();
  } catch (err) {
    showMessage(saleMessage, errorText(err), true);
  }
});

saleProduct.addEventListener("change", updateSalePreview);
saleForm.elements.quantity.addEventListener("input", updateSalePreview);

const productForm = document.querySelector("#product-form");
const productSubmit = document.querySelector("#product-submit");
const productCancel = document.querySelector("#product-cancel");
const productMessage = document.querySelector("#product-message");
const productsStatus = document.querySelector("#products-status");
const productsList = document.querySelector("#products-list");
const formTitle = document.querySelector("#form-title");

function createProductItem(product) {
  const item = document.createElement("li");
  item.className = "admin-item";
  item.classList.toggle("is-inactive", !product.is_active);

  const img = document.createElement("img");
  img.className = "admin-item-img";
  img.src = product.image;
  img.alt = "";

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

  const info = document.createElement("div");
  info.className = "admin-item-info";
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
  productsList.replaceChildren(...products.map(createProductItem));
  productsStatus.hidden = products.length > 0;
  showMessage(productsStatus, "В каталоге нет видеокарт. Добавьте первую через форму выше.", false);
  fillSaleProducts();
}

async function loadProducts() {
  try {
    products = await api("/api/products?all=true");
    renderProducts();
  } catch (error) {
    showMessage(productsStatus, errorText(error), true);
  }
}

function replaceProduct(updated) {
  products = products.map((product) => (product.id === updated.id ? updated : product));
  renderProducts();
}

async function toggleActive(product) {
  try {
    replaceProduct(await api(`/api/products/${product.id}`, "PUT", { ...product, is_active: !product.is_active }));
  } catch (error) {
    alert(errorText(error));
  }
}

async function deleteProduct(product) {
  if (!confirm(`Удалить «${product.name}» навсегда? Чтобы только убрать из каталога, нажмите «Скрыть».`)) {
    return;
  }
  try {
    await api(`/api/products/${product.id}`, "DELETE");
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
  for (const field of ["name", "brand", "description", "price", "image"]) {
    productForm.elements[field].value = product[field];
  }
  formTitle.textContent = `Изменить видеокарту (id ${product.id})`;
  productSubmit.textContent = "Сохранить изменения";
  productCancel.hidden = false;
  showMessage(productMessage, "", false);
  productForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

function stopEdit() {
  editingId = null;
  productForm.reset();
  formTitle.textContent = "Добавить видеокарту";
  productSubmit.textContent = "Добавить в каталог";
  productCancel.hidden = true;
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

  let error = "";
  if (data.name.length < 2) error = "Введите название (минимум 2 символа).";
  else if (data.brand === "") error = "Выберите бренд.";
  else if (data.description.length < 5) error = "Введите описание (минимум 5 символов).";
  else if (!Number.isInteger(data.price) || data.price <= 0) error = "Цена должна быть целым положительным числом.";
  if (error) {
    showMessage(productMessage, error, true);
    return;
  }

  try {
    if (editingId === null) {
      const created = await api("/api/products", "POST", data);
      products.push(created);
      renderProducts();
      productForm.reset();
      showMessage(productMessage, `«${created.name}» добавлена в каталог (id ${created.id}).`, false);
    } else {
      const current = products.find((product) => product.id === editingId);
      const updated = await api(`/api/products/${editingId}`, "PUT", { ...data, is_active: current.is_active });
      replaceProduct(updated);
      stopEdit();
      showMessage(productMessage, `«${updated.name}» сохранена.`, false);
    }
  } catch (err) {
    showMessage(productMessage, errorText(err), true);
  }
});

productCancel.addEventListener("click", () => {
  stopEdit();
  showMessage(productMessage, "", false);
});

saleForm.elements.sold_at.value = today();
loadSales();
loadProducts();

const cardsBox = document.querySelector("#cards");
const cardsStatus = document.querySelector("#cards-status");

function formatPrice(price) {
  return price.toLocaleString("ru-RU") + " ₸";
}


function createCard(product, rank) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.brand = product.brand;     
  card.style.setProperty("--rank", rank);

  const img = document.createElement("img");
  img.className = "card-img";
  img.src = product.image;
  img.alt = "Видеокарта " + product.name;

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = product.name;

  const text = document.createElement("p");
  text.className = "card-text";
  text.textContent = product.description;

  const price = document.createElement("p");
  price.className = "card-price";
  price.textContent = formatPrice(product.price);

  body.append(title, text, price);
  card.append(img, body);
  return card;
}

async function loadProducts() {
  cardsStatus.textContent = "Загрузка каталога…";

  try {
    const response = await fetch("/api/products");
    if (!response.ok) {
      throw new Error("Сервер ответил статусом " + response.status);
    }
    const products = await response.json();

    if (products.length === 0) {
      cardsStatus.textContent = "Каталог пока пуст.";
      return;
    }

    
    const byPrice = [...products].sort((a, b) => a.price - b.price);
    products.forEach((product) => {
      const rank = byPrice.indexOf(product) + 1;
      cardsBox.append(createCard(product, rank));
    });

    cardsStatus.hidden = true;

    
    initFavourites();
    initCatalogFilter();
  } catch (error) {
    cardsStatus.textContent = "Не удалось загрузить каталог. Сервер не отвечает — попробуйте обновить страницу позже.";
    cardsStatus.classList.add("is-error");
  }
}

document.addEventListener("DOMContentLoaded", loadProducts);

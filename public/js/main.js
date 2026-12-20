document.addEventListener('DOMContentLoaded', () => {
  initBurger();
  initScrollToTop();
  initFavourites();
  initCatalogFilter();
});

function initBurger() {
  const header = document.querySelector('.header');
  const btn = header && header.querySelector('.burger');
  if (!btn) return;

  const setOpen = (open) => {
    header.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!header.classList.contains('menu-open'));
  });

  header.querySelectorAll('.nav-link').forEach((link) =>
    link.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 767) setOpen(false);
  });
}

function initScrollToTop() {
  if (!document.querySelector('.hero')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.setAttribute('aria-label', 'Наверх');
  btn.textContent = '↑';
  document.body.appendChild(btn);

  const toggle = () => btn.classList.toggle('visible', window.scrollY > 400);
  window.addEventListener('scroll', toggle, { passive: true });
  toggle();

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function initFavourites() {
  const cards = document.querySelectorAll('.catalog .card');
  if (!cards.length) return;

  const KEY = 'renderx-favourites';

  const load = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch { return []; }
  };
  const save = (list) => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
  };

  let favs = load();

  const counter = document.createElement('div');
  counter.className = 'fav-counter';
  counter.title = 'Избранное';
  counter.innerHTML = '♥ <span id="fav-count">0</span>';
  document.querySelector('.header-inner').appendChild(counter);
  const countEl = counter.querySelector('#fav-count');

  const render = () => {
    countEl.textContent = favs.length;
    cards.forEach((card) => {
      const id = card.querySelector('.card-title').textContent.trim();
      const on = favs.includes(id);
      const btn = card.querySelector('.fav-btn');
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on);
      btn.textContent = on ? '♥' : '♡';
    });
  };

  cards.forEach((card) => {
    const id = card.querySelector('.card-title').textContent.trim();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fav-btn';
    btn.setAttribute('aria-label', 'В избранное: ' + id);
    btn.addEventListener('click', () => {
      favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
      save(favs);
      render();
    });
    card.appendChild(btn);
  });

  render();
}

function initCatalogFilter() {
  const cards = document.querySelectorAll('.catalog .card');
  const toolbar = document.querySelector('.catalog-toolbar');
  if (!cards.length || !toolbar) return;

  const box = document.createElement('div');
  box.className = 'catalog-search';
  box.innerHTML = `
    <input type="search" id="name-filter" class="search-input" placeholder="Поиск по названию" aria-label="Поиск по названию">
    <select id="price-filter" class="search-input" aria-label="Цена">
      <option value="0-Infinity">Любая цена</option>
      <option value="0-200000">до 200 000 ₸</option>
      <option value="200000-400000">200 000 – 400 000 ₸</option>
      <option value="400000-Infinity">от 400 000 ₸</option>
    </select>`;
  toolbar.after(box);

  const empty = document.createElement('p');
  empty.className = 'no-results';
  empty.textContent = 'Ничего не найдено';
  empty.hidden = true;
  document.querySelector('.catalog .cards').after(empty);

  const nameInput = box.querySelector('#name-filter');
  const priceSelect = box.querySelector('#price-filter');

  const apply = () => {
    const query = nameInput.value.trim().toLowerCase();
    const [min, max] = priceSelect.value.split('-').map(Number);

    cards.forEach((card) => {
      const title = card.querySelector('.card-title').textContent.toLowerCase();
      const price = Number(card.querySelector('.card-price').textContent.replace(/\D/g, ''));
      const match = title.includes(query) && price >= min && price < max;
      card.classList.toggle('is-hidden', !match);
    });

    const visible = [...cards].filter((c) => c.getClientRects().length > 0).length;
    empty.hidden = visible > 0;
  };

  nameInput.addEventListener('input', apply);
  priceSelect.addEventListener('change', apply);
  document.querySelectorAll('.ctl').forEach((r) => r.addEventListener('change', apply));
}

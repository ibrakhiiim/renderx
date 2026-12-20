INSERT INTO products (name, brand, description, price, image) VALUES
('GeForce RTX 4060',       'NVIDIA', '8 ГБ GDDR6, 115 Вт. Для игр в Full HD.',            189000, 'img/gpu-rtx-4060.svg'),
('GeForce RTX 4070 SUPER', 'NVIDIA', '12 ГБ GDDR6X, 220 Вт. Для 1440p и рендера.',        389000, 'img/gpu-rtx-4070-super.svg'),
('GeForce RTX 4080 SUPER', 'NVIDIA', '16 ГБ GDDR6X, 320 Вт. Для 4K и видеомонтажа.',      679000, 'img/gpu-rtx-4080-super.svg'),
('GeForce RTX 5070',       'NVIDIA', '12 ГБ GDDR7, 250 Вт. Для 1440p и нейросетей.',      429000, 'img/gpu-rtx-5070.svg'),
('GeForce RTX 5080',       'NVIDIA', '16 ГБ GDDR7, 360 Вт. Для 4K с трассировкой лучей.', 649000, 'img/gpu-rtx-5080.svg'),
('Radeon RX 7600',         'AMD',    '8 ГБ GDDR6, 165 Вт. Для игр в Full HD.',            159000, 'img/gpu-rx-7600.svg'),
('Radeon RX 7800 XT',      'AMD',    '16 ГБ GDDR6, 263 Вт. Для 1440p с запасом.',         309000, 'img/gpu-rx-7800-xt.svg'),
('Radeon RX 7900 XTX',     'AMD',    '24 ГБ GDDR6, 355 Вт. Для 4K и тяжёлых 3D-сцен.',    569000, 'img/gpu-rx-7900-xtx.svg'),
('Radeon RX 9070 XT',      'AMD',    '16 ГБ GDDR6, 304 Вт. Для 1440p и 4K-гейминга.',     359000, 'img/gpu-rx-9070-xt.svg'),
('Intel Arc B580',         'Intel',  '12 ГБ GDDR6, 190 Вт. Бюджетный выбор для 1440p.',   149000, 'img/gpu-arc-b580.svg');

INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
SELECT id, name, price, 10, 'ТОО «Game Zone»', '2026-11-04' FROM products WHERE name = 'GeForce RTX 4060';
INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
SELECT id, name, price, 1, 'Ерлан Сапаров', '2026-11-12' FROM products WHERE name = 'GeForce RTX 5080';
INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
SELECT id, name, price, 4, 'Студия «Kadr»', '2026-11-20' FROM products WHERE name = 'Radeon RX 7900 XTX';
INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
SELECT id, name, price, 2, 'Айгерим Нурланова', '2026-11-27' FROM products WHERE name = 'Radeon RX 9070 XT';
INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
SELECT id, name, price, 6, 'ИП «PC Build Almaty»', '2026-12-03' FROM products WHERE name = 'GeForce RTX 5070';
INSERT INTO sales (product_id, product_name, price, quantity, customer, sold_at)
SELECT id, name, price, 3, 'ИП «PC Build Almaty»', '2026-12-10' FROM products WHERE name = 'Intel Arc B580';

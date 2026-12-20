DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS job_applications;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  brand       VARCHAR(10)  NOT NULL CHECK (brand IN ('NVIDIA', 'AMD', 'Intel')),
  description VARCHAR(200) NOT NULL,
  price       INTEGER      NOT NULL CHECK (price > 0),
  image       VARCHAR(255) NOT NULL DEFAULT 'img/gpu-default.svg',
  is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE applications (
  id            SERIAL PRIMARY KEY,
  company       VARCHAR(100) NOT NULL,
  name          VARCHAR(100) NOT NULL,
  phone         VARCHAR(30)  NOT NULL,
  email         VARCHAR(100),
  business_type VARCHAR(50)  NOT NULL,
  volume        INTEGER      NOT NULL CHECK (volume BETWEEN 5 AND 500),
  message       TEXT,
  status        VARCHAR(20)  NOT NULL DEFAULT 'new'
                CHECK (status IN ('new', 'accepted', 'processing', 'waiting', 'shipping', 'done', 'cancelled')),
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE job_applications (
  id          SERIAL PRIMARY KEY,
  vacancy     VARCHAR(50)  NOT NULL CHECK (vacancy IN ('Оператор колл-центра', 'Веб-дизайнер')),
  name        VARCHAR(100) NOT NULL,
  phone       VARCHAR(30)  NOT NULL,
  resume_url  VARCHAR(500) CHECK (resume_url IS NULL OR resume_url LIKE 'http%'),
  status      VARCHAR(20)  NOT NULL DEFAULT 'new'
              CHECK (status IN ('new', 'review', 'interview', 'hired', 'rejected')),
  created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE TABLE sales (
  id           SERIAL PRIMARY KEY,
  product_id   INTEGER      REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(100) NOT NULL,
  price        INTEGER      NOT NULL CHECK (price > 0),
  quantity     INTEGER      NOT NULL CHECK (quantity BETWEEN 1 AND 1000),
  customer     VARCHAR(100) NOT NULL,
  sold_at      DATE         NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);

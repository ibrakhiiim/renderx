// Подключение к PostgreSQL.
// Pool держит несколько открытых соединений и выдаёт их каждому запросу.
// Все настройки (и пароль) берутся из файла .env — в коде пароля нет.
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

module.exports = pool;

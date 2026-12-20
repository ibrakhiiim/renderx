require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const settings = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};
const dbName = process.env.DB_NAME;

async function main() {
  if (!/^[a-z0-9_]+$/.test(dbName || "")) {
    throw new Error("DB_NAME в .env должен состоять из латинских букв, цифр и _");
  }

  const admin = new Client({ ...settings, database: "postgres" });
  await admin.connect();
  const found = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
  if (found.rowCount === 0) {
    await admin.query(`CREATE DATABASE ${dbName}`);
    console.log(`База ${dbName} создана`);
  } else {
    console.log(`База ${dbName} уже есть`);
  }
  await admin.end();

  const db = new Client({ ...settings, database: dbName });
  await db.connect();
  for (const file of ["schema.sql", "seed.sql"]) {
    const sql = fs.readFileSync(path.join(__dirname, file), "utf8");
    await db.query(sql);
    console.log(`${file} — готово`);
  }
  const count = await db.query("SELECT COUNT(*) FROM products");
  console.log(`В каталоге ${count.rows[0].count} видеокарт. Теперь запустите: npm start`);
  await db.end();
}

main().catch((err) => {
  console.error("Ошибка:", err.message);
  if (err.code === "28P01") console.error("Неверный пароль: проверьте DB_PASSWORD в .env");
  if (err.code === "ECONNREFUSED") console.error("PostgreSQL не отвечает: проверьте DB_PORT в .env и что сервер запущен");
  process.exit(1);
});

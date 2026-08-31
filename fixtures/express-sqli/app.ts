import express from "express";
import mysql from "mysql2";

const app = express();
app.use(express.json());

const pool = mysql.createPool({
  host: "localhost",
  user: "app",
  password: process.env.DB_PASSWORD,
  database: "catalog",
});

// Search products by a user-supplied query string.
// The `q` parameter is concatenated directly into the SQL text, allowing
// an attacker to inject arbitrary SQL.
app.get("/api/products/search", async (req, res) => {
  const q = String(req.query.q ?? "");
  const sql = `SELECT id, name, price FROM products WHERE name LIKE '%${q}%'`;
  const [rows] = await pool.promise().query(sql);
  res.json(rows);
});

app.listen(3001, () => {
  console.log("catalog api listening on 3001");
});

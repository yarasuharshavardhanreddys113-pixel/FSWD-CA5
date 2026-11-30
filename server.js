import cors from "cors";
import express from "express";
import pg from "pg";

const app = express();

// TODO 1: these three values are hardcoded. Read them from environment variables.
const port = process.env.PORT||5000;
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

// Retry until PostgreSQL is ready, then create the table
async function initDB() {
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS habits (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )`
      );
      console.log("Database ready");
      return;
    } catch (err) {
      console.log(`Waiting for database... (attempt ${attempt})`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  console.error("Could not connect to the database after 10 attempts");
}

initDB();

// Does not touch the database, so it works even before the DB is ready
app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/api/habits", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM habits ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/api/habits", async (req, res) => {
  const title = (req.body.title || "").trim();
  if (!title) return res.status(400).json({ error: "title is required" });
  try {
    const result = await pool.query(
      "INSERT INTO habits (title) VALUES ($1) RETURNING *",
      [title]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Database error" });
  }
});

app.listen(port, () => console.log(`API running on port ${port}`));

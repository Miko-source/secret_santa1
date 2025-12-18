import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import { openDb, initDb } from "./db.js";


const app = express();

// proxy / tunnel (Render, FIT apod.)
app.set("trust proxy", true);
app.use(express.json());

// cesty
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🔹 STATIKA MUSÍ BÝT PŘED ROUTAMI
app.use(express.static(path.join(__dirname, "public")));

// ======================
// DB INIT
// ======================
const db = openDb();
await initDb(db);

// 🌱 SEED – jen pokud je povolen
if (process.env.RUN_SEED === "true") {
  console.log("🌱 Spouštím seed...");
  execSync("node seed.js", { stdio: "inherit" });
  console.log("🌱 Seed hotový");
}

// ======================
// DB HELPERS
// ======================
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

// ======================
// API
// ======================
app.get("/api/participants", async (req, res) => {
  try {
    const rows = await all(
      "SELECT id, name, is_taken FROM participants ORDER BY name"
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: "DB error", detail: e.message });
  }
});

app.get("/api/unchosen", async (req, res) => {
  try {
    const rows = await all(
      "SELECT id, name FROM participants WHERE chosen = 0 OR chosen IS NULL ORDER BY name"
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({
      error: "DB error",
      detail: e.message
    });
  }
});



app.post("/api/draw", async (req, res) => {
  try {
    const drawerId = Number(req.body?.drawer_id);
    if (!drawerId || Number.isNaN(drawerId)) {
      return res.status(400).json({ error: "Missing/invalid drawer_id" });
    }

    const drawer = await get(
      "SELECT id, name FROM participants WHERE id = ?",
      [drawerId]
    );

    if (!drawer) {
      return res.status(404).json({ error: "Drawer not found" });
    }

    const candidates = await all(
      `
      SELECT id, name
      FROM participants
      WHERE id != ?
        AND is_taken = 0
      ORDER BY RANDOM()
      LIMIT 1
      `,
      [drawerId]
    );

    if (!candidates.length) {
      return res.status(400).json({
        error: "Už na tebe nikdu nezbyl :("
      });
    }
    

    const winner = candidates[0];

    await run(
      "UPDATE participants SET is_taken = 1 WHERE id = ?",
      [winner.id]
    );

    res.json({ drawer, winner });
  } catch (e) {
    res.status(500).json({
      error: "Server error",
      detail: e.message
    });
  }
});

app.post("/api/choose", async (req, res) => {
  const name = req.body?.name?.trim();

  if (!name) {
    return res.status(400).json({ error: "Chybí jméno." });
  }

  const person = await get(
    "SELECT id, chosen FROM participants WHERE name = ?",
    [name]
  );

  if (!person) {
    return res.status(404).json({
      error: "Žádného takového tenistu neznám."
    });
  }

  if (person.chosen === 1) {
    return res.status(409).json({
      error: "doufám, že tohle se nestalo, ale toto jméno už bylo zvoleno někým jiným."
    });
  }

  await run(
    "UPDATE participants SET chosen = 1 WHERE id = ?",
    [person.id]
  );

  res.json({ ok: true });
});

app.get("/api/remaining", async (req, res) => {
  const rows = await all(
    "SELECT id, name FROM participants WHERE chosen = 0"
  );
  res.json(rows);
});


// ======================
// SERVER START
// ======================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🎄 Server běží na portu ${PORT}`);
});


const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "12345678";

app.post("/api/reveal-last", async (req, res) => {
  const { password } = req.body;

  if (password !== ADMIN_PASSWORD) {
    return res.status(403).json({ error: "Špatné heslo" });
  }

  const rows = await all(
    "SELECT id, name FROM participants WHERE chosen = 0"
  );

  if (rows.length !== 1) {
    return res.status(400).json({ error: "Neexistuje přesně jeden účastník" });
  }

  res.json(rows[0]);
});

import { openDb, initDb } from "./db.js";

const db = openDb();
await initDb(db);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

const mode = process.argv[2];

if (mode === "add") {
  const name = process.argv.slice(3).join(" ").trim();
  if (!name) {
    console.log('Použití: node seed.js add "Jméno Příjmení"');
    process.exit(1);
  }
  try {
    await run("INSERT INTO participants(name) VALUES (?)", [name]);
    console.log(`Přidáno: ${name}`);
  } catch (e) {
    console.error("Chyba:", e.message);
  } finally {
    db.close();
  }
} else {
  // demo seed
  const demo = ["Miko", "Barca", "Maty", "Oly", "Lucka"];
  for (const n of demo) {
    try {
      await run("INSERT OR IGNORE INTO participants(name) VALUES (?)", [n]);
    } catch {}
  }
  const rows = await all("SELECT id, name FROM participants ORDER BY id");
  console.log("Aktuální účastníci:");
  for (const r of rows) console.log(`- ${r.id}: ${r.name}`);
  db.close();
}

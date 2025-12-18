import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

sqlite3.verbose();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DB_PATH =
  process.env.DB_PATH || path.join(__dirname, "santa.sqlite");


export function openDb() {
  const db = new sqlite3.Database(DB_PATH);
  return db;
}

export function initDb(db) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(
        `
        CREATE TABLE IF NOT EXISTS participants (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          is_taken INTEGER DEFAULT 0,
          chosen INTEGER DEFAULT 0
        );
        `,
        (err) => {
          if (err) return reject(err);
          resolve();
        }
      );
    });
  });
}

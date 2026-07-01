import "dotenv/config";
import {readdir, readFile} from "node:fs/promises";
import {join, resolve} from "node:path";
import pg from "pg";

const folderName = process.argv[2];

if (!folderName) {
  throw new Error("Usage: node scripts/run-sql.mjs <migrations|seeds>");
}

const databaseUrl =
  process.env.DATABASE_URL ??
  `postgres://${process.env.POSTGRES_USER ?? "peptidecheck"}:${process.env.POSTGRES_PASSWORD ?? "change-me-postgres"}@localhost:5432/${process.env.POSTGRES_DB ?? "peptidecheck"}`;

const folder = resolve(new URL("..", import.meta.url).pathname, folderName);
const files = (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort();

if (files.length === 0) {
  console.log(`No SQL files found in ${folder}`);
  process.exit(0);
}

const client = new pg.Client({connectionString: databaseUrl});
await client.connect();

try {
  for (const file of files) {
    const sql = await readFile(join(folder, file), "utf8");
    console.log(`Applying ${folderName}/${file}`);
    await client.query(sql);
  }
} finally {
  await client.end();
}


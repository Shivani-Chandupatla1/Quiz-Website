// =============================================================================
// Tiny JSON-file "database" (server only).
//
// All data lives in <project>/data/db.json. This keeps the project free of
// external services so it's easy to learn from. It works great for local
// development, but for a real deployment you'd swap this file for a real
// database (Postgres, MongoDB, ...). Because every other file only uses
// readDb() and updateDb(), that swap would only touch this file.
//
// NOTE: hosts like Vercel have a read-only filesystem, so this file-based
// approach only works when running `npm run dev` / `npm start` on your machine.
// =============================================================================
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Database } from "@/types/quiz";
import { seedCourses } from "@/data/questions";
import { hashPassword } from "./password";

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Default admin account created on first run.
// Override them with ADMIN_EMAIL / ADMIN_PASSWORD in a .env.local file.
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "admin@quizz.com").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin123";

/** Build the starting database: one admin user + the seed courses. */
async function createInitialDb(): Promise<Database> {
  return {
    users: [
      {
        id: randomUUID(),
        name: "Administrator",
        email: ADMIN_EMAIL,
        passwordHash: await hashPassword(ADMIN_PASSWORD),
        role: "admin",
        createdAt: new Date().toISOString(),
      },
    ],
    // structuredClone so we never mutate the imported seed array
    courses: structuredClone(seedCourses),
    enrollments: [],
    results: [],
  };
}

async function writeDb(db: Database): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

// Seeding is done once per server process; this promise prevents two requests
// that arrive at the same moment from both creating the file.
let seeding: Promise<Database> | null = null;

/** Read the whole database. Creates and seeds it on first use. */
export async function readDb(): Promise<Database> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return JSON.parse(raw) as Database;
  } catch (err) {
    // ENOENT = "file does not exist" -> first run, so seed it.
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    seeding ??= createInitialDb().then(async (db) => {
      await writeDb(db);
      return db;
    });
    return seeding;
  }
}

// Every write waits for the previous one to finish (a simple queue), so two
// requests saving at the same time can't overwrite each other's changes.
let writeQueue: Promise<unknown> = Promise.resolve();

/**
 * Safely change the database.
 * `mutator` receives the current data, changes it in place, and may return a
 * value which updateDb passes back to the caller.
 *
 * Example:
 *   await updateDb((db) => { db.enrollments.push(newEnrollment); });
 */
export function updateDb<T>(mutator: (db: Database) => T | Promise<T>): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await writeDb(db);
    return result;
  });
  // Keep the queue alive even if this write throws.
  writeQueue = run.catch(() => undefined);
  return run;
}

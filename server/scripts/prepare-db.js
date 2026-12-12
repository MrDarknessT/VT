import "dotenv/config";
import { mkdir, open } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";

const url = process.env.DATABASE_URL;
if (!url?.startsWith("file:")) throw new Error("DATABASE_URL должен указывать на локальный файл SQLite");
const name = url.slice(5);
const file = isAbsolute(name) ? name : resolve("prisma", name);
await mkdir(dirname(file), { recursive: true });
const handle = await open(file, "a");
await handle.close();

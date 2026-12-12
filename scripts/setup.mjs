import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
const values = {
  JWT_ACCESS_SECRET: randomBytes(48).toString("hex"),
  JWT_REFRESH_SECRET: randomBytes(48).toString("hex"),
  ADMIN_PASSWORD: randomBytes(12).toString("base64url"),
  DEMO_PASSWORD: randomBytes(12).toString("base64url"),
};
if (!existsSync("server/.env"))
  writeFileSync(
    "server/.env",
    `DATABASE_URL=file:./dev.db
PORT=5174
CLIENT_ORIGIN=http://localhost:5173
${Object.entries(values)
  .map(([k, v]) => k + "=" + v)
  .join("\n")}
`,
  );
if (!existsSync(".env"))
  writeFileSync(
    ".env",
    `CLIENT_ORIGIN=http://localhost:8080
${Object.entries(values)
  .map(([k, v]) => k + "=" + v)
  .join("\n")}
`,
  );
console.log(
  "Настройки созданы. Пароли локальных демо-аккаунтов находятся в server/.env",
);

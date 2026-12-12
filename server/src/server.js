import "dotenv/config";
import { app } from "./app.js";
import { db } from "./db.js";
import { publishDue } from "./domain.js";
const port = Number(process.env.PORT || 5174);
if (
  [process.env.JWT_ACCESS_SECRET, process.env.JWT_REFRESH_SECRET].some(
    (v) => !v || v.length < 32,
  )
)
  throw new Error("Укажите JWT-ключи в .env");
await publishDue();
const server = app.listen(port, () =>
  console.log(JSON.stringify({ event: "server.started", port })),
);
const timer = setInterval(
  () => publishDue().catch((error) => console.error(error)),
  10000,
);
async function stop() {
  clearInterval(timer);
  server.close(async () => {
    await db.$disconnect();
    process.exit(0);
  });
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);

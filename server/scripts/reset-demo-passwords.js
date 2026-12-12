import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/db.js";
const accounts = [
  ["artyomkolbashko@gmail.com", process.env.ADMIN_PASSWORD],
  ["test@gmail.com", process.env.DEMO_PASSWORD],
];
if (accounts.some(([, password]) => !password || password.length < 8)) {
  throw new Error("Укажите ADMIN_PASSWORD и DEMO_PASSWORD в окружении.");
}
try {
  for (const [email, password] of accounts) {
    const user = await db.user.findUnique({ where: { email } });
    if (!user) continue;
    await db.$transaction([
      db.user.update({
        where: { id: user.id },
        data: { passwordHash: await bcrypt.hash(password, 12) },
      }),
      db.refreshSession.deleteMany({ where: { userId: user.id } }),
    ]);
  }
  console.log("Пароли демонстрационных аккаунтов обновлены.");
} finally {
  await db.$disconnect();
}

import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
const env = Object.fromEntries(
  readFileSync(new URL("../../.env", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((v) => v.includes("="))
    .map((v) => {
      const i = v.indexOf("=");
      return [v.slice(0, i), v.slice(i + 1)];
    }),
);
test("администратор меняет чужую запись и блокирует пользователя", async ({
  page,
  request,
}) => {
  const email = `admincheck${Date.now()}@example.com`;
  const registration = await request.post("/api/auth/register", {
    data: { email, password: "TestPassword123" },
  });
  const session = await registration.json();
  const created = await request.post("/api/posts", {
    headers: { Authorization: "Bearer " + session.token },
    data: {
      title: "Проверка прав администратора",
      excerpt: "Приватная запись для проверки модерации.",
      content: "Текст приватной записи, который проверяет администратор блога.",
      date: "2026-12-12",
      status: "draft",
      visibility: "private",
      tags: ["тест"],
    },
  });
  const post = await created.json();
  await page.goto("/login");
  await page
    .getByLabel("Email", { exact: true })
    .fill("artyomkolbashko@gmail.com");
  await page.getByLabel("Пароль", { exact: true }).fill(env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await page.getByRole("link", { name: "Админ", exact: true }).click();
  await page.getByLabel("Поиск", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Найти", exact: true }).click();
  await page
    .getByRole("button", { name: "Заблокировать", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Разблокировать", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Разблокировать", exact: true })
    .click();
  await page.goto(`/posts/${post.id}/edit`);
  await page
    .getByLabel("Заголовок", { exact: true })
    .fill("Администратор исправил запись");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Администратор исправил запись" }),
  ).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Удалить", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Есть о чём рассказать" }),
  ).toBeVisible();
});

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
test("читаемая ошибка и вход двух демонстрационных аккаунтов", async ({
  page,
}) => {
  await page.goto("/login");
  await page
    .getByLabel("Email", { exact: true })
    .fill("artyomkolbashko@gmail.com");
  await page.getByLabel("Пароль", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Неверный email или пароль.",
  );
  await page.getByLabel("Пароль", { exact: true }).fill(env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Админ", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("test@gmail.com");
  await page.getByLabel("Пароль", { exact: true }).fill(env.DEMO_PASSWORD);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Профиль", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Админ", exact: true }),
  ).toHaveCount(0);
});

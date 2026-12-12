import { test, expect } from "@playwright/test";
test("черновик, предпросмотр, публикация и удаление", async ({ page }) => {
  const email = `reader${Date.now()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill("PassForTest123");
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await page.getByRole("link", { name: "Написать", exact: true }).click();
  await page
    .getByLabel("Заголовок", { exact: true })
    .fill("Проверка черновика");
  await page
    .getByLabel("Краткое описание", { exact: true })
    .fill("Простой текст описания для проверки формы.");
  await page
    .getByLabel("Текст поста", { exact: true })
    .fill(
      "Обычный текст публикации. Проверяем создание записи от начала до конца.",
    );
  await page.getByLabel("Теги через запятую").fill("тест,заметки");
  await page.getByRole("button", { name: "Предпросмотр", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Проверка черновика" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "К редактору" }).click();
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Проверка черновика" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Редактировать", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Статус", exact: true })
    .selectOption("published");
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Нравится 0", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("Ваш комментарий").fill("Всё работает, спасибо.");
  await page.getByRole("button", { name: "Отправить", exact: true }).click();
  await expect(page.getByText("Всё работает, спасибо.")).toBeVisible();
  await page.getByRole("button", { name: "Нравится 0", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Нравится 1", exact: true }),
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

import { expect, test } from "vitest";
import { validatePost } from "./validation.js";
const post = {
  title: "Тест",
  excerpt: "Обычная заметка для проверки.",
  content: "Полный текст заметки для проверки.",
  tags: "код",
  status: "draft",
};
test("короткий текст отклоняется", () =>
  expect(validatePost({ ...post, content: "нет" })).toContain("Текст"));
test("черновик проходит проверку", () => expect(validatePost(post)).toBe(""));
test("расписание требует будущую дату", () =>
  expect(validatePost({ ...post, status: "scheduled" })).toContain("будущее"));

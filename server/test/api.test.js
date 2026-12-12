import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const folder = await mkdtemp(join(tmpdir(), "shortko-"));
process.env.DATABASE_URL =
  "file:" + join(folder, "test.db").replaceAll("\\", "/");
await writeFile(join(folder, "test.db"), "");
process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "a".repeat(64);
process.env.JWT_REFRESH_SECRET = "b".repeat(64);
execFileSync(
  process.execPath,
  ["node_modules/prisma/build/index.js", "migrate", "deploy"],
  { env: process.env },
);
const { app, registry } = await import("../src/app.js");
const { db } = await import("../src/db.js");
const { publishDue } = await import("../src/domain.js");
let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = "http://localhost:" + server.address().port;
});
after(async () => {
  await new Promise((r) => server.close(r));
  await db.$disconnect();
  registry.clear();
  await rm(folder, { recursive: true, force: true });
});
async function request(path, method = "GET", data, token, cookie) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return {
    status: response.status,
    body: response.status === 204 ? null : await response.json(),
    cookie: response.headers.get("set-cookie")?.split(";")[0],
  };
}
let alice, bob, admin, post;
const payload = {
  title: "Запись",
  excerpt: "Простой текст описания публикации.",
  content: "Длинный текст публикации для проверки доступа.",
  date: "2026-12-12",
  status: "draft",
  visibility: "public",
  tags: ["тест"],
};
test("регистрация, хеш пароля, JWT и ротация refresh", async () => {
  alice = (
    await request("/api/auth/register", "POST", {
      email: "alice@example.com",
      password: "password123",
    })
  ).body;
  bob = (
    await request("/api/auth/register", "POST", {
      email: "bob@example.com",
      password: "password123",
    })
  ).body;
  const result = await request("/api/auth/login", "POST", {
    email: "alice@example.com",
    password: "password123",
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.expiresIn, 900);
  const refreshed = await request(
    "/api/auth/refresh",
    "POST",
    undefined,
    undefined,
    result.cookie,
  );
  assert.equal(refreshed.status, 200);
  assert.equal(
    (
      await request(
        "/api/auth/refresh",
        "POST",
        undefined,
        undefined,
        result.cookie,
      )
    ).status,
    401,
  );
  await request(
    "/api/auth/logout",
    "POST",
    undefined,
    undefined,
    refreshed.cookie,
  );
  assert.equal(
    (
      await request(
        "/api/auth/refresh",
        "POST",
        undefined,
        undefined,
        refreshed.cookie,
      )
    ).status,
    401,
  );
  const user = await db.user.findUnique({
    where: { email: "alice@example.com" },
  });
  assert.ok(user.passwordHash.startsWith("$2"));
  await db.user.update({
    where: { id: alice.user.id },
    data: { role: "admin" },
  });
  admin = (
    await request("/api/auth/login", "POST", {
      email: "alice@example.com",
      password: "password123",
    })
  ).body;
});
test("черновик, предпросмотр автора, публикация, теги и запрет чужого редактирования", async () => {
  post = (await request("/api/posts", "POST", payload, bob.token)).body;
  assert.equal((await request("/api/posts/" + post.id)).status, 404);
  assert.equal(
    (await request("/api/posts/" + post.id, "GET", undefined, bob.token))
      .status,
    200,
  );
  assert.equal(
    (
      await request(
        "/api/posts/" + post.id,
        "PATCH",
        { ...payload, status: "published" },
        bob.token,
      )
    ).status,
    200,
  );
  assert.equal((await request("/api/posts/" + post.id)).status, 200);
  const stranger = (
    await request("/api/auth/register", "POST", {
      email: "other@example.com",
      password: "password123",
    })
  ).body;
  assert.equal(
    (await request("/api/posts/" + post.id, "PATCH", payload, stranger.token))
      .status,
    403,
  );
  assert.equal(
    (
      await request(
        "/api/posts/" + post.id,
        "PATCH",
        { ...payload, status: "published", visibility: "private" },
        bob.token,
      )
    ).status,
    200,
  );
  assert.equal((await request("/api/posts/" + post.id)).status, 404);
  assert.equal(
    (await request("/api/posts/" + post.id, "GET", undefined, admin.token))
      .status,
    200,
  );
  await request(
    "/api/posts/" + post.id,
    "PATCH",
    { ...payload, status: "published" },
    bob.token,
  );
  assert.ok((await request("/api/tags")).body.some((t) => t.name === "тест"));
});
test("комментарии, единственная реакция и рекомендации", async () => {
  const comment = await request(
    `/api/posts/${post.id}/comments`,
    "POST",
    { content: "Понятно, спасибо." },
    bob.token,
  );
  assert.equal(comment.status, 201);
  await request(`/api/posts/${post.id}/likes`, "PUT", { value: 1 }, bob.token);
  await request(`/api/posts/${post.id}/likes`, "PUT", { value: -1 }, bob.token);
  assert.equal(await db.like.count({ where: { postId: post.id } }), 1);
  assert.equal((await request(`/api/posts/${post.id}`)).body.dislikes, 1);
  await request(
    "/api/posts",
    "POST",
    { ...payload, title: "Похожая тема", status: "published" },
    bob.token,
  );
  assert.equal(
    (await request(`/api/posts/${post.id}/recommendations`)).body.length,
    1,
  );
  assert.equal(
    (
      await request(
        "/api/comments/" + comment.body.id,
        "DELETE",
        undefined,
        bob.token,
      )
    ).status,
    204,
  );
});
test("роль администратора, блокировка, валидация, расписание и здоровье", async () => {
  assert.equal(
    (await request("/api/admin/users", "GET", undefined, bob.token)).status,
    403,
  );
  assert.equal(
    (await request("/api/admin/users", "GET", undefined, admin.token)).status,
    200,
  );
  const scheduled = await request(
    "/api/posts",
    "POST",
    {
      ...payload,
      status: "scheduled",
      scheduledAt: new Date(Date.now() + 60000).toISOString(),
    },
    bob.token,
  );
  assert.equal(scheduled.status, 201);
  await db.post.update({
    where: { id: scheduled.body.id },
    data: { scheduledAt: new Date(0) },
  });
  await publishDue();
  assert.equal(
    (await request("/api/posts/" + scheduled.body.id)).body.status,
    "published",
  );
  assert.equal(
    (await request("/api/posts", "POST", {}, bob.token)).status,
    400,
  );
  await request(
    "/api/admin/users/" + bob.user.id,
    "PATCH",
    { blocked: true },
    admin.token,
  );
  assert.equal(
    (await request("/api/profile", "GET", undefined, bob.token)).status,
    401,
  );
  assert.equal((await request("/health/ready")).status, 200);
});

test("ошибки авторизации возвращаются читаемым русским текстом", async () => {
  const result = await request("/api/auth/login", "POST", {
    email: "missing@example.com",
    password: "wrong-password",
  });
  assert.equal(result.status, 401);
  assert.equal(result.body.message, "Неверный email или пароль.");
  const invalid = await request("/api/auth/register", "POST", {});
  assert.equal(invalid.body.message, "Некорректные данные пользователя.");
  const unknown = await request("/api/unknown");
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.message, "Маршрут не найден.");
});

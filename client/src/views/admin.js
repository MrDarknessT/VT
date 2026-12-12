import { api } from "../api.js";
import { escape, bindForm, notify } from "../ui.js";
import { navigate } from "../router.js";
export async function admin(app, active) {
  const params = new URLSearchParams(location.search);
  const q = params.get("q") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [data, tags] = await Promise.all([
    api("/admin/users?" + new URLSearchParams({ q, page, limit: 10 })),
    api("/tags"),
  ]);
  if (!active()) return;
  app.innerHTML = `<h1>Управление блогом</h1><p>Все посты доступны администратору в ленте, включая черновики и приватные записи.</p><section class="panel"><h2>Пользователи</h2><form id="search-users" class="filters"><label>Поиск<input name="q" value="${escape(q)}" maxlength="100"></label><button type="submit">Найти</button></form>${data.users.map((u) => `<div class="user-row"><span>${escape(u.name || u.email)}<small>${escape(u.email)}</small></span><label>Роль<select data-role="${u.id}"><option value="user" ${u.role === "user" ? "selected" : ""}>Пользователь</option><option value="admin" ${u.role === "admin" ? "selected" : ""}>Администратор</option></select></label><button data-block="${u.id}" data-blocked="${u.blocked}" class="ghost">${u.blocked ? "Разблокировать" : "Заблокировать"}</button></div>`).join("")}<nav class="pagination">${page > 1 ? `<a href="/admin?q=${encodeURIComponent(q)}&page=${page - 1}">Назад</a>` : ""}<span>${page}</span>${page * 10 < data.total ? `<a href="/admin?q=${encodeURIComponent(q)}&page=${page + 1}">Дальше</a>` : ""}</nav></section><section class="panel"><h2>Теги</h2><form id="tag-form"><label>Новый тег<input name="name" required maxlength="30"></label><p class="error" role="alert"></p><button type="submit">Добавить</button></form>${tags.map((t) => `<div class="user-row"><span>#${escape(t.name)}</span><button class="ghost" data-edit-tag="${t.id}">Изменить</button><button class="ghost" data-delete-tag="${t.id}">Удалить</button></div>`).join("")}</section>`;
  async function action(path, method, data) {
    try {
      await api(path, method, data);
      notify("Изменения сохранены");
      if (active()) await admin(app, active);
    } catch (e) {
      notify(e.message);
    }
  }
  bindForm(app.querySelector("#search-users"), (data) =>
    navigate("/admin?" + new URLSearchParams(data)),
  );
  bindForm(app.querySelector("#tag-form"), async (data) => {
    await api("/tags", "POST", Object.fromEntries(data));
    if (active()) await admin(app, active);
  });
  app
    .querySelectorAll("[data-role]")
    .forEach((s) =>
      s.addEventListener("change", () =>
        action("/admin/users/" + s.dataset.role, "PATCH", { role: s.value }),
      ),
    );
  app
    .querySelectorAll("[data-block]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        action("/admin/users/" + b.dataset.block, "PATCH", {
          blocked: b.dataset.blocked !== "true",
        }),
      ),
    );
  app.querySelectorAll("[data-edit-tag]").forEach((b) =>
    b.addEventListener("click", () => {
      const t = tags.find((t) => t.id === Number(b.dataset.editTag));
      const name = prompt("Название тега", t.name);
      if (name?.trim()) action("/tags/" + t.id, "PATCH", { name });
    }),
  );
  app.querySelectorAll("[data-delete-tag]").forEach((b) =>
    b.addEventListener("click", () => {
      if (confirm("Удалить тег со всех постов?"))
        action("/tags/" + b.dataset.deleteTag, "DELETE");
    }),
  );
}

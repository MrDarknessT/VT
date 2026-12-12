import { api, getSession } from "../api.js";
import { escape, card, bindForm, notify } from "../ui.js";
import { navigate } from "../router.js";
export async function detail(app, id, active) {
  const [p, comments, recs] = await Promise.all([
    api("/posts/" + id),
    api(`/posts/${id}/comments`),
    api(`/posts/${id}/recommendations`),
  ]);
  if (!active()) return;
  const user = getSession()?.user;
  const edit = user && (user.id === p.ownerId || user.role === "admin");
  app.innerHTML = `<a class="back" href="/">К ленте</a><article class="article"><div class="meta">${escape(p.author.name)} / ${escape(p.date)} / ${escape(p.status)} / ${p.visibility === "private" ? "приватная" : "для всех"}</div><h1>${escape(p.title)}</h1><p class="lead">${escape(p.excerpt)}</p><div class="body-text">${escape(p.content)}</div><div class="tags">${p.tags.map((t) => `<a href="/?tag=${encodeURIComponent(t)}">#${escape(t)}</a>`).join("")}</div><div class="actions"><button data-reaction="1" class="${p.myReaction === 1 ? "selected" : "ghost"}" ${!user || p.status !== "published" ? "disabled" : ""}>Нравится ${p.likes}</button><button data-reaction="-1" class="${p.myReaction === -1 ? "selected" : "ghost"}" ${!user || p.status !== "published" ? "disabled" : ""}>Не нравится ${p.dislikes}</button>${edit ? `<a class="button" href="/posts/${id}/edit">Редактировать</a><button id="delete-post" class="danger">Удалить</button>` : ""}</div></article><section class="panel"><h2>Комментарии</h2>${comments.length ? comments.map((c) => `<article class="comment"><strong>${escape(c.user.name)}</strong><p>${escape(c.content)}</p>${user && (user.id === c.userId || user.role === "admin") ? `<div class="actions"><button class="ghost" data-edit-comment="${c.id}">Изменить</button><button class="ghost" data-delete-comment="${c.id}">Удалить</button></div>` : ""}</article>`).join("") : "<p>Пока никто не ответил.</p>"}${user && p.status === "published" ? '<form id="comment-form"><label>Ваш комментарий<textarea name="content" required maxlength="2000"></textarea></label><p class="error" role="alert"></p><button type="submit">Отправить</button></form>' : "<p>Комментарии и реакции доступны после входа и публикации поста.</p>"}</section>${recs.length ? `<section><h2>По соседству с этой темой</h2>${recs.map(card).join("")}</section>` : ""}`;
  async function action(path, method, data) {
    try {
      await api(path, method, data);
      if (active()) await detail(app, id, active);
    } catch (e) {
      notify(e.message);
    }
  }
  app.querySelectorAll("[data-reaction]").forEach((button) =>
    button.addEventListener("click", async () => {
      button.disabled = true;
      const value = Number(button.dataset.reaction);
      await action(
        `/posts/${id}/likes`,
        p.myReaction === value ? "DELETE" : "PUT",
        p.myReaction === value ? undefined : { value },
      );
    }),
  );
  app.querySelector("#delete-post")?.addEventListener("click", async () => {
    if (!confirm("Удалить публикацию?")) return;
    try {
      await api("/posts/" + id, "DELETE");
      notify("Публикация удалена");
      navigate("/");
    } catch (e) {
      notify(e.message);
    }
  });
  if (app.querySelector("#comment-form"))
    bindForm(app.querySelector("#comment-form"), async (data) => {
      await api(`/posts/${id}/comments`, "POST", Object.fromEntries(data));
      if (active()) await detail(app, id, active);
    });
  app.querySelectorAll("[data-delete-comment]").forEach((b) =>
    b.addEventListener("click", () => {
      if (confirm("Удалить комментарий?"))
        action("/comments/" + b.dataset.deleteComment, "DELETE");
    }),
  );
  app.querySelectorAll("[data-edit-comment]").forEach((b) =>
    b.addEventListener("click", () => {
      const c = comments.find((c) => c.id === Number(b.dataset.editComment));
      const content = prompt("Текст комментария", c.content);
      if (content?.trim()) action("/comments/" + c.id, "PATCH", { content });
    }),
  );
}

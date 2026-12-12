import { api } from "../api.js";
import { bindForm, escape, notify } from "../ui.js";
import { validatePost } from "../validation.js";
import { navigate } from "../router.js";
export async function editor(app, id, active) {
  const post = id ? await api("/posts/" + id) : {};
  if (!active()) return;
  app.innerHTML = `<section class="editor"><h1>${id ? "Редактирование" : "Новая запись"}</h1><button id="preview-button" class="ghost">Предпросмотр</button><article id="preview" class="article" hidden></article><form id="editor"><label>Заголовок<input name="title" required maxlength="100" value="${escape(post.title)}"></label><label>Краткое описание<textarea name="excerpt" required minlength="20" maxlength="500">${escape(post.excerpt)}</textarea></label><label>Текст поста<textarea class="content-input" name="content" required minlength="20" maxlength="30000">${escape(post.content)}</textarea></label><label>Теги через запятую<input name="tags" value="${escape((post.tags || []).join(", "))}"></label><div class="filters"><label>Статус<select name="status"><option value="draft">Черновик</option><option value="published">Опубликовать</option><option value="scheduled">По расписанию</option></select></label><label>Видимость<select name="visibility"><option value="public">Для всех</option><option value="private">Только мне и администратору</option></select></label><label>Дата<input type="date" name="date" required value="${escape(post.date || new Date().toISOString().slice(0, 10))}"></label></div><label id="schedule">Время публикации<input type="datetime-local" name="scheduledAt"></label><p class="error" role="alert"></p><button type="submit">Сохранить</button></form></section>`;
  const form = app.querySelector("form");
  form.elements.status.value = post.status || "draft";
  form.elements.visibility.value = post.visibility || "public";
  if (post.scheduledAt)
    form.elements.scheduledAt.value = new Date(
      new Date(post.scheduledAt).getTime() -
        new Date().getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);
  function schedule() {
    app.querySelector("#schedule").hidden =
      form.elements.status.value !== "scheduled";
    form.elements.scheduledAt.required =
      form.elements.status.value === "scheduled";
  }
  schedule();
  form.elements.status.addEventListener("change", schedule);
  app.querySelector("#preview-button").addEventListener("click", () => {
    const preview = app.querySelector("#preview");
    const showing = preview.hidden;
    preview.hidden = !showing;
    form.hidden = showing;
    app.querySelector("#preview-button").textContent = showing
      ? "К редактору"
      : "Предпросмотр";
    if (showing) {
      const v = Object.fromEntries(new FormData(form));
      preview.innerHTML = `<h1>${escape(v.title || "Без заголовка")}</h1><p class="lead">${escape(v.excerpt)}</p><div class="body-text">${escape(v.content)}</div>`;
    }
  });
  bindForm(form, async (data) => {
    const v = Object.fromEntries(data);
    const error = validatePost(v);
    if (error) throw new Error(error);
    const saved = await api(
      id ? "/posts/" + id : "/posts",
      id ? "PATCH" : "POST",
      {
        ...v,
        tags: v.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        scheduledAt:
          v.status === "scheduled"
            ? new Date(v.scheduledAt).toISOString()
            : null,
      },
    );
    notify("Запись сохранена");
    navigate("/posts/" + saved.id);
  });
}

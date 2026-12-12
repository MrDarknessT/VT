import { api } from "../api.js";
import { escape, card, state } from "../ui.js";
import { navigate } from "../router.js";
export async function feed(app, mine, active) {
  const params = new URLSearchParams(location.search);
  const q = params.get("q") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const tag = params.get("tag") || "";
  const status = params.get("status") || "";
  app.innerHTML = `<section class="intro"><p class="eyebrow">Личный опыт. Полезные находки. Живой разговор.</p><h1>${mine ? "Мои записи" : "Есть о чём рассказать"}</h1><p>${mine ? "Черновики, приватные заметки и опубликованные истории." : "Без лишнего шума. Пишем о том, что пробовали сами."}</p><a class="button" href="/new">Написать пост</a></section><form id="filters" class="filters"><label>Поиск<input name="q" value="${escape(q)}" maxlength="100" placeholder="Название или текст"></label><label>Тег<select name="tag"><option value="">Все теги</option></select></label>${mine ? '<label>Статус<select name="status"><option value="">Все</option><option value="draft">Черновики</option><option value="published">Опубликованные</option><option value="scheduled">По расписанию</option></select></label>' : ""}<button type="submit">Найти</button></form><div id="results">${state("Загрузка...")}</div>`;
  const form = app.querySelector("#filters");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = new URLSearchParams(new FormData(form));
    navigate((mine ? "/mine" : "/") + "?" + p);
  });
  const tags = await api("/tags");
  if (!active()) return;
  form.elements.tag.innerHTML += [
    ...new Set([...tags.map((t) => t.name), ...(tag ? [tag] : [])]),
  ]
    .map((t) => `<option value="${escape(t)}">${escape(t)}</option>`)
    .join("");
  form.elements.tag.value = tag;
  if (mine) form.elements.status.value = status;
  const data = await api(
    "/posts?" +
      new URLSearchParams({
        q,
        page,
        tag,
        mine: String(mine),
        ...(status ? { status } : {}),
      }),
  );
  if (!active()) return;
  app.querySelector("#results").innerHTML = data.posts.length
    ? `<div class="feed">${data.posts.map(card).join("")}</div>`
    : state("Пока ничего нет", "Попробуйте другой запрос или создайте запись.");
  app.querySelector("#results").insertAdjacentHTML(
    "beforeend",
    `<nav class="pagination" aria-label="Страницы">${Array.from(
      { length: Math.ceil(data.total / 9) },
      (_, i) => {
        const p = new URLSearchParams(params);
        p.set("page", i + 1);
        return `<a class="button ${page === i + 1 ? "selected" : "ghost"}" href="${mine ? "/mine" : "/"}?${escape(p)}">${i + 1}</a>`;
      },
    ).join("")}</nav>`,
  );
}

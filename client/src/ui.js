export function escape(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
export function state(title, message = "", retry = false) {
  return `<section class="panel" role="status"><h2>${escape(title)}</h2><p>${escape(message)}</p>${retry ? '<button id="retry">Повторить</button>' : ""}</section>`;
}
export function card(p) {
  return `<article class="card"><div class="meta">${escape(p.author.name)}<span>${escape(p.date)} / ${p.status === "draft" ? "черновик" : p.status === "scheduled" ? "по расписанию" : "публикация"}${p.visibility === "private" ? " / приватная" : ""}</span></div><h2><a href="/posts/${p.id}">${escape(p.title)}</a></h2><p>${escape(p.excerpt)}</p><div class="tags">${p.tags.map((t) => `<a href="/?tag=${encodeURIComponent(t)}">#${escape(t)}</a>`).join("")}</div><div class="meta">Нравится ${p.likes} / Не нравится ${p.dislikes} / Комментарии ${p.commentsCount}</div></article>`;
}
let timer;
export function notify(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (toast.hidden = true), 4000);
}
export function bindForm(form, action) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const previousError = form.querySelector('[role="alert"]');
    if (previousError) {
      previousError.textContent = "";
      previousError.hidden = true;
    }
    const buttons = form.querySelectorAll('button[type="submit"]');
    buttons.forEach((b) => (b.disabled = true));
    try {
      await action(new FormData(form));
    } catch (error) {
      const box = form.querySelector('[role="alert"]');
      if (box) {
        box.textContent = error.message;
        box.hidden = false;
      } else notify(error.message);
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  });
}

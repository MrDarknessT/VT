import { api } from "../api.js";
import { escape, bindForm, notify } from "../ui.js";
export async function profile(app, active) {
  const p = await api("/profile");
  if (!active()) return;
  app.innerHTML = `<section class="narrow"><h1>Профиль</h1><p>${escape(p.email)} / ${escape(p.role)}</p><form><label>Имя<input name="name" required maxlength="60" value="${escape(p.name)}"></label><label>О себе<textarea name="bio" maxlength="500">${escape(p.bio)}</textarea></label><p class="error" role="alert"></p><button type="submit">Сохранить профиль</button></form></section>`;
  bindForm(app.querySelector("form"), async (data) => {
    await api("/profile", "PATCH", Object.fromEntries(data));
    notify("Профиль сохранён");
  });
}

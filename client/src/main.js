import { getSession, refresh, logout } from "./api.js";
import { startRouter, navigate } from "./router.js";
import { state, notify } from "./ui.js";
import { feed } from "./views/feed.js";
import { detail } from "./views/detail.js";
import { editor } from "./views/editor.js";
import { authPage } from "./views/auth.js";
import { profile } from "./views/profile.js";
import { admin } from "./views/admin.js";
import "./styles.css";
document.querySelector("#root").innerHTML =
  '<header><div class="header-inner"><a class="brand" href="/">коротко<span> /</span></a><nav id="navigation" aria-label="Главная навигация"></nav></div></header><main id="app"></main><footer>Коротко. Место для мыслей и разговоров.</footer><div id="toast" class="toast" role="status" hidden></div>';
const app = document.querySelector("#app");
let generation = 0;
function navigation() {
  const user = getSession()?.user;
  document.querySelector("#navigation").innerHTML =
    `<a href="/">Лента</a>${user ? `<a href="/mine">Мои записи</a><a href="/new">Написать</a><a href="/profile">Профиль</a>${user.role === "admin" ? '<a href="/admin">Админ</a>' : ""}<button id="logout" class="ghost">Выйти</button>` : '<a href="/login">Войти</a>'}`;
  document.querySelector("#logout")?.addEventListener("click", async () => {
    try {
      await logout();
      navigate("/");
    } catch (e) {
      notify(e.message);
    }
  });
}
async function render() {
  const current = ++generation;
  const active = () => current === generation;
  const path = location.pathname;
  const user = getSession()?.user;
  navigation();
  const protectedPage =
    ["/new", "/mine", "/profile", "/admin"].includes(path) ||
    /^\/posts\/\d+\/edit$/.test(path);
  if (protectedPage && !user) {
    navigate("/login");
    return;
  }
  if (path === "/admin" && user.role !== "admin") {
    app.innerHTML = state("Нет доступа");
    return;
  }
  if (["/login", "/register"].includes(path) && user) {
    navigate("/");
    return;
  }
  app.innerHTML = state("Загрузка...");
  try {
    if (path === "/" || path === "/mine")
      await feed(app, path === "/mine", active);
    else if (path === "/login" || path === "/register")
      authPage(app, path === "/register");
    else if (path === "/new") await editor(app, null, active);
    else if (/^\/posts\/\d+\/edit$/.test(path))
      await editor(app, path.split("/")[2], active);
    else if (/^\/posts\/\d+$/.test(path))
      await detail(app, path.split("/")[2], active);
    else if (path === "/profile") await profile(app, active);
    else if (path === "/admin") await admin(app, active);
    else
      app.innerHTML =
        state("404", "Страница не найдена.") + '<a href="/">К ленте</a>';
  } catch (error) {
    if (!active()) return;
    app.innerHTML = state(
      error.status === 404
        ? "Запись не найдена"
        : "Не удалось загрузить страницу",
      error.message,
      true,
    );
    app.querySelector("#retry").addEventListener("click", render);
    navigation();
  }
}
await refresh().catch(() => null);
startRouter(render);

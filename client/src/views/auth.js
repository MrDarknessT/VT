import { login } from "../api.js";
import { bindForm } from "../ui.js";
import { navigate } from "../router.js";
export function authPage(app, register) {
  app.innerHTML = `<section class="narrow"><p class="eyebrow">Свой уголок в интернете</p><h1>${register ? "Новый аккаунт" : "С возвращением"}</h1><form><label>Email<input type="email" name="email" required maxlength="120" autocomplete="email"></label><label>Пароль<input type="password" name="password" required minlength="${register ? 8 : 1}" maxlength="72" autocomplete="${register ? "new-password" : "current-password"}"></label><p class="error auth-error" role="alert" hidden></p><button type="submit">${register ? "Создать аккаунт" : "Войти"}</button><a href="${register ? "/login" : "/register"}">${register ? "Уже есть аккаунт" : "Зарегистрироваться"}</a></form></section>`;
  bindForm(app.querySelector("form"), async (data) => {
    await login(register ? "register" : "login", Object.fromEntries(data));
    navigate("/");
  });
}

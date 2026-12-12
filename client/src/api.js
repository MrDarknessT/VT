const base = import.meta.env.VITE_API_URL || "/api";
let session = null;
let refreshing = null;
export const getSession = () => session;
function setSession(value) { session = value; }
async function checked(response) {
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.message || "Сервер недоступен");
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}
export async function refresh() {
  if (!refreshing)
    refreshing = fetch(base + "/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then(checked)
      .then((value) => {
        setSession(value);
        return value;
      })
      .catch((error) => {
        setSession(null);
        throw error;
      })
      .finally(() => {
        refreshing = null;
      });
  return refreshing;
}
export async function login(mode, data) {
  const value = await checked(
    await fetch(base + "/auth/" + mode, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  );
  setSession(value);
  return value;
}
export async function logout() {
  await checked(
    await fetch(base + "/auth/logout", {
      method: "POST",
      credentials: "include",
    }),
  );
  setSession(null);
}
export async function api(path, method = "GET", data) {
  const send = () =>
    fetch(base + path, {
      method,
      credentials: "include",
      headers: {
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(session ? { Authorization: "Bearer " + session.token } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  let response = await send();
  if (response.status === 401 && session) {
    await refresh();
    response = await send();
  }
  return checked(response);
}

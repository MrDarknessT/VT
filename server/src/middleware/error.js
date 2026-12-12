import { HttpError } from "../errors.js";

export function notFound(req, res, next) {
  next(new HttpError(404, "NOT_FOUND", "Маршрут не найден."));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const malformed =
    error instanceof SyntaxError && error.status === 400 && "body" in error;
  if (error.code === "P2025")
    error = new HttpError(404, "NOT_FOUND", "Запись не найдена.");
  if (error.code === "P2002")
    error = new HttpError(409, "CONFLICT", "Такая запись уже существует.");
  const status = malformed
    ? 400
    : error instanceof HttpError
      ? error.status
      : 500;
  const body = {
    error: malformed
      ? "BAD_JSON"
      : error instanceof HttpError
        ? error.code
        : "INTERNAL_ERROR",
    message: malformed
      ? "Некорректный JSON."
      : error instanceof HttpError
        ? error.message
        : "Внутренняя ошибка сервера.",
  };
  if (error instanceof HttpError && error.details) body.details = error.details;
  if (status === 500) console.error(error);
  res.status(status).json(body);
}

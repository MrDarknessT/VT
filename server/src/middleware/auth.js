import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { HttpError } from "../errors.js";
export async function optionalAuth(req, res, next) {
  const header = req.get("Authorization");
  if (!header) return next();
  try {
    const match = /^Bearer (\S+)$/.exec(header);
    if (!match) throw new Error();
    const payload = jwt.verify(match[1], process.env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      issuer: "longread-shortko",
      audience: "longread-client",
    });
    if (payload.type !== "access") throw new Error();
    const user = await db.user.findUnique({
      where: { id: Number(payload.sub) },
    });
    if (!user || user.blocked) throw new Error();
    req.user = user;
    req.userId = user.id;
    next();
  } catch {
    next(new HttpError(401, "UNAUTHORIZED", "Войдите в аккаунт заново."));
  }
}
export function auth(req, res, next) {
  if (!req.user)
    return next(new HttpError(401, "UNAUTHORIZED", "Требуется вход."));
  next();
}
export function admin(req, res, next) {
  if (req.user?.role !== "admin")
    return next(
      new HttpError(403, "FORBIDDEN", "Доступно только администратору."),
    );
  next();
}

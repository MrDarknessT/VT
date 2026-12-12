import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

export const accessSeconds = 15 * 60;
export const refreshSeconds = 7 * 24 * 60 * 60;
export const cookieName = "refresh_token";

const common = {
  algorithm: "HS256",
  issuer: "longread-shortko",
  audience: "longread-client",
};

export function accessToken(userId) {
  return jwt.sign({ type: "access" }, process.env.JWT_ACCESS_SECRET, {
    ...common,
    subject: String(userId),
    expiresIn: accessSeconds,
  });
}

export function refreshToken(userId) {
  const id = randomUUID();
  const token = jwt.sign({ type: "refresh" }, process.env.JWT_REFRESH_SECRET, {
    ...common,
    subject: String(userId),
    jwtid: id,
    expiresIn: refreshSeconds,
  });
  return {
    id,
    token,
    tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + refreshSeconds * 1000),
  };
}

export function verifyRefresh(token) {
  const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
    algorithms: ["HS256"],
    issuer: common.issuer,
    audience: common.audience,
  });
  if (
    payload.type !== "refresh" ||
    !payload.jti ||
    !/^[1-9]\d*$/.test(payload.sub)
  )
    throw new Error("Неверный refresh-токен");
  return {
    userId: Number(payload.sub),
    id: payload.jti,
    tokenHash: createHash("sha256").update(token).digest("hex"),
  };
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure:
      process.env.COOKIE_SECURE !== "false" &&
      process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: refreshSeconds * 1000,
  };
}

export function clearCookieOptions() {
  const options = cookieOptions();
  delete options.maxAge;
  return options;
}

import { userView } from "../domain.js";
import bcrypt from "bcryptjs";
import { db } from "../db.js";
import { HttpError } from "../errors.js";
import { loginSchema, signupSchema } from "../validation/auth.js";
import {
  accessSeconds,
  accessToken,
  clearCookieOptions,
  cookieName,
  cookieOptions,
  refreshToken,
  verifyRefresh,
} from "../auth/tokens.js";

function parse(schema, body) {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  throw new HttpError(
    422,
    "VALIDATION_ERROR",
    "РќРµРєРѕСЂСЂРµРєС‚РЅС‹Рµ РґР°РЅРЅС‹Рµ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ.",
    result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  );
}

function answer(user) {
  return {
    user: userView(user),
    token: accessToken(user.id),
    tokenType: "Bearer",
    expiresIn: accessSeconds,
  };
}

async function startSession(user, res) {
  const refresh = refreshToken(user.id);
  await db.refreshSession.create({
    data: {
      id: refresh.id,
      tokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
      userId: user.id,
    },
  });
  res.cookie(cookieName, refresh.token, cookieOptions());
  return answer(user);
}

export async function signup(req, res) {
  const { email, password } = parse(signupSchema, req.body);
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await db.user.create({ data: { email, passwordHash } });
    res.status(201).json(await startSession(user, res));
  } catch (error) {
    if (error.code === "P2002")
      throw new HttpError(
        409,
        "EMAIL_EXISTS",
        "РџРѕР»СЊР·РѕРІР°С‚РµР»СЊ СЃ С‚Р°РєРёРј email СѓР¶Рµ СЃСѓС‰РµСЃС‚РІСѓРµС‚.",
      );
    throw error;
  }
}

export async function login(req, res) {
  const { email, password } = parse(loginSchema, req.body);
  const user = await db.user.findUnique({ where: { email } });
  if (
    !user ||
    user.blocked ||
    !(await bcrypt.compare(password, user.passwordHash))
  )
    throw new HttpError(
      401,
      "BAD_CREDENTIALS",
      "РќРµРІРµСЂРЅС‹Р№ email РёР»Рё РїР°СЂРѕР»СЊ.",
    );
  res.json(await startSession(user, res));
}

export async function refresh(req, res) {
  const token = req.cookies.refresh_token;
  let current;
  try {
    if (!token) throw new Error("РќРµС‚ С‚РѕРєРµРЅР°");
    current = verifyRefresh(token);
  } catch {
    throw new HttpError(
      401,
      "INVALID_REFRESH",
      "РЎРµР°РЅСЃ РёСЃС‚С‘Рє. Р’РѕР№РґРёС‚Рµ СЃРЅРѕРІР°.",
    );
  }
  const next = refreshToken(current.userId);
  const updated = await db.refreshSession.updateMany({
    where: {
      id: current.id,
      userId: current.userId,
      tokenHash: current.tokenHash,
      expiresAt: { gt: new Date() },
    },
    data: { id: next.id, tokenHash: next.tokenHash, expiresAt: next.expiresAt },
  });
  if (updated.count !== 1)
    throw new HttpError(
      401,
      "INVALID_REFRESH",
      "РЎРµР°РЅСЃ РёСЃС‚С‘Рє. Р’РѕР№РґРёС‚Рµ СЃРЅРѕРІР°.",
    );
  const user = await db.user.findUnique({ where: { id: current.userId } });
  if (!user || user.blocked)
    throw new HttpError(401, "BLOCKED", "Аккаунт заблокирован.");
  res.cookie(cookieName, next.token, cookieOptions());
  res.json(answer(user));
}

export async function logout(req, res) {
  try {
    const current = verifyRefresh(req.cookies[cookieName]);
    await db.refreshSession.deleteMany({
      where: { id: current.id, tokenHash: current.tokenHash },
    });
  } catch {
    res.clearCookie(cookieName, clearCookieOptions());
    return res.status(204).end();
  }
  res.clearCookie(cookieName, clearCookieOptions());
  res.status(204).end();
}

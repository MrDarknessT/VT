import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { auth, admin } from "../middleware/auth.js";
import { asyncHandler as wrap } from "../middleware/async-handler.js";
import { HttpError } from "../errors.js";
import { parse, id, userView, pagination } from "../domain.js";
const router = Router();
router.get(
  "/admin/users",
  auth,
  admin,
  wrap(async (req, res) => {
    const p = pagination(req.query);
    const where = {
      OR: [{ email: { contains: p.q } }, { name: { contains: p.q } }],
    };
    res.json({
      users: (
        await db.user.findMany({
          where,
          skip: (p.page - 1) * p.limit,
          take: p.limit,
          orderBy: { id: "asc" },
        })
      ).map(userView),
      total: await db.user.count({ where }),
    });
  }),
);
router.patch(
  "/admin/users/:id",
  auth,
  admin,
  wrap(async (req, res) => {
    const userId = id(req.params.id);
    const data = parse(
      z
        .object({
          role: z.enum(["user", "admin"]).optional(),
          blocked: z.boolean().optional(),
        })
        .strict(),
      req.body,
    );
    if (userId === req.user.id)
      throw new HttpError(
        400,
        "SELF_CHANGE",
        "Свою роль и блокировку здесь менять нельзя.",
      );
    const user = await db.$transaction(async (tx) => {
      const u = await tx.user.update({ where: { id: userId }, data });
      if (data.blocked)
        await tx.refreshSession.deleteMany({ where: { userId } });
      return u;
    });
    res.json(userView(user));
  }),
);

export default router;

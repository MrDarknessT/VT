import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { auth } from "../middleware/auth.js";
import { asyncHandler as wrap } from "../middleware/async-handler.js";

import { parse, id, userView } from "../domain.js";
const router = Router();
router.get("/profile", auth, (req, res) => res.json(userView(req.user)));
router.patch(
  "/profile",
  auth,
  wrap(async (req, res) => {
    const data = parse(
      z
        .object({
          name: z.string().trim().min(1).max(60),
          bio: z.string().trim().max(500),
        })
        .strict(),
      req.body,
    );
    res.json(
      userView(await db.user.update({ where: { id: req.user.id }, data })),
    );
  }),
);

export default router;

import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { auth, admin } from "../middleware/auth.js";
import { asyncHandler as wrap } from "../middleware/async-handler.js";

import { parse, id, visibleWhere } from "../domain.js";
const router = Router();
router.get(
  "/tags",
  wrap(async (req, res) => {
    const tags = await db.tag.findMany({
      where:
        req.user?.role === "admin"
          ? {}
          : { posts: { some: { post: visibleWhere(req.user) } } },
      orderBy: { name: "asc" },
    });
    res.json(tags);
  }),
);
router.post(
  "/tags",
  auth,
  admin,
  wrap(async (req, res) => {
    const data = parse(
      z.object({ name: z.string().trim().min(1).max(30) }).strict(),
      req.body,
    );
    res.status(201).json(await db.tag.create({ data }));
  }),
);
router.patch(
  "/tags/:id",
  auth,
  admin,
  wrap(async (req, res) => {
    const data = parse(
      z.object({ name: z.string().trim().min(1).max(30) }).strict(),
      req.body,
    );
    res.json(await db.tag.update({ where: { id: id(req.params.id) }, data }));
  }),
);
router.delete(
  "/tags/:id",
  auth,
  admin,
  wrap(async (req, res) => {
    await db.tag.delete({ where: { id: id(req.params.id) } });
    res.status(204).end();
  }),
);

export default router;

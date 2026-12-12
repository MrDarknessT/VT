import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { auth } from "../middleware/auth.js";
import { asyncHandler as wrap } from "../middleware/async-handler.js";
import { HttpError } from "../errors.js";
import { parse, id, visiblePost } from "../domain.js";
const router = Router();
router.put(
  "/posts/:id/likes",
  auth,
  wrap(async (req, res) => {
    const post = await visiblePost(req.user, id(req.params.id));
    if (post.status !== "published")
      throw new HttpError(
        400,
        "BAD_STATUS",
        "Реакции доступны после публикации.",
      );
    const { value } = parse(
      z.object({ value: z.union([z.literal(1), z.literal(-1)]) }).strict(),
      req.body,
    );
    res.json(
      await db.like.upsert({
        where: { postId_userId: { postId: post.id, userId: req.user.id } },
        create: { postId: post.id, userId: req.user.id, value },
        update: { value },
      }),
    );
  }),
);
router.delete(
  "/posts/:id/likes",
  auth,
  wrap(async (req, res) => {
    const post = await visiblePost(req.user, id(req.params.id));
    await db.like.deleteMany({
      where: { postId: post.id, userId: req.user.id },
    });
    res.status(204).end();
  }),
);

export default router;

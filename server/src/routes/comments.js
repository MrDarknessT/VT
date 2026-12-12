import { Router } from "express";

import { db } from "../db.js";
import { auth, admin } from "../middleware/auth.js";
import { asyncHandler as wrap } from "../middleware/async-handler.js";
import { HttpError } from "../errors.js";
import { parse, id, authorView, visiblePost, commentSchema } from "../domain.js";
const router = Router();
router.get(
  "/posts/:id/comments",
  wrap(async (req, res) => {
    const post = await visiblePost(req.user, id(req.params.id));
    res.json(
      (
        await db.comment.findMany({
          where: { postId: post.id },
          include: { user: true },
          orderBy: { createdAt: "asc" },
        })
      ).map((c) => ({ ...c, user: authorView(c.user) })),
    );
  }),
);
router.post(
  "/posts/:id/comments",
  auth,
  wrap(async (req, res) => {
    const post = await visiblePost(req.user, id(req.params.id));
    if (post.status !== "published")
      throw new HttpError(
        400,
        "BAD_STATUS",
        "Комментарии доступны после публикации.",
      );
    const c = await db.comment.create({
      data: {
        ...parse(commentSchema, req.body),
        postId: post.id,
        userId: req.user.id,
      },
      include: { user: true },
    });
    res.status(201).json({ ...c, user: authorView(c.user) });
  }),
);
async function commentForEdit(req) {
  const c = await db.comment.findUnique({ where: { id: id(req.params.id) } });
  if (!c) throw new HttpError(404, "NOT_FOUND", "Комментарий не найден.");
  await visiblePost(req.user, c.postId);
  if (c.userId !== req.user.id && req.user.role !== "admin")
    throw new HttpError(403, "FORBIDDEN", "Нет доступа к комментарию.");
  return c;
}
router.patch(
  "/comments/:id",
  auth,
  wrap(async (req, res) => {
    const c = await commentForEdit(req);
    res.json(
      await db.comment.update({
        where: { id: c.id },
        data: parse(commentSchema, req.body),
      }),
    );
  }),
);
router.delete(
  "/comments/:id",
  auth,
  wrap(async (req, res) => {
    const c = await commentForEdit(req);
    await db.comment.delete({ where: { id: c.id } });
    res.status(204).end();
  }),
);

export default router;

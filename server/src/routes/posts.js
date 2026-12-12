import { Router } from "express";

import { db } from "../db.js";
import { auth } from "../middleware/auth.js";
import { asyncHandler as wrap } from "../middleware/async-handler.js";
import { HttpError } from "../errors.js";
import { parse, id, authorView, visibleWhere, visiblePost, editablePost, postSchema, pagination } from "../domain.js";
const router = Router();
const include = {
  owner: true,
  tags: { include: { tag: true } },
  likes: true,
  _count: { select: { comments: true } },
};
function view(post, user) {
  return {
    id: post.id,
    ownerId: post.ownerId,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    date: post.date,
    status: post.status,
    visibility: post.visibility,
    scheduledAt: post.scheduledAt,
    author: authorView(post.owner),
    tags: post.tags.map((t) => t.tag.name),
    likes: post.likes.filter((l) => l.value === 1).length,
    dislikes: post.likes.filter((l) => l.value === -1).length,
    myReaction: post.likes.find((l) => l.userId === user?.id)?.value || 0,
    commentsCount: post._count.comments,
  };
}
function postData(data) {
  const names = [...new Set(data.tags)];
  const { tags, ...fields } = data;
  return {
    ...fields,
    scheduledAt: data.status === "scheduled" ? data.scheduledAt : null,
    tagsJson: JSON.stringify(tags),
    tags: {
      create: names.map((name) => ({
        tag: { connectOrCreate: { where: { name }, create: { name } } },
      })),
    },
  };
}
router.get(
  "/posts",
  wrap(async (req, res) => {
    const p = pagination(req.query);
    if (p.mine === "true" && !req.user)
      throw new HttpError(401, "UNAUTHORIZED", "Войдите в аккаунт.");
    const where = {
      AND: [
        visibleWhere(req.user),
        ...(p.mine === "true" ? [{ ownerId: req.user.id }] : []),
        ...(p.status ? [{ status: p.status }] : []),
        ...(p.tag ? [{ tags: { some: { tag: { name: p.tag } } } }] : []),
        {
          OR: [
            { title: { contains: p.q } },
            { excerpt: { contains: p.q } },
            { content: { contains: p.q } },
          ],
        },
      ],
    };
    const [total, posts] = await db.$transaction([
      db.post.count({ where }),
      db.post.findMany({
        where,
        include,
        orderBy: [{ date: "desc" }, { id: "desc" }],
        skip: (p.page - 1) * p.limit,
        take: p.limit,
      }),
    ]);
    res.json({
      posts: posts.map((p) => view(p, req.user)),
      total,
      page: p.page,
      limit: p.limit,
    });
  }),
);
router.post(
  "/posts",
  auth,
  wrap(async (req, res) => {
    const data = parse(postSchema, req.body);
    const post = await db.post.create({
      data: { ...postData(data), ownerId: req.user.id },
      include,
    });
    req.log.info({
      event: "post.created",
      postId: post.id,
      userId: req.user.id,
    });
    res.status(201).json(view(post, req.user));
  }),
);
router.get(
  "/posts/:id",
  wrap(async (req, res) => {
    await visiblePost(req.user, id(req.params.id));
    res.json(
      view(
        await db.post.findUnique({ where: { id: id(req.params.id) }, include }),
        req.user,
      ),
    );
  }),
);
router.patch(
  "/posts/:id",
  auth,
  wrap(async (req, res) => {
    const post = await editablePost(req.user, id(req.params.id));
    const data = parse(postSchema, req.body);
    const updated = await db.$transaction(async (tx) => {
      await tx.postTag.deleteMany({ where: { postId: post.id } });
      return tx.post.update({
        where: { id: post.id },
        data: postData(data),
        include,
      });
    });
    res.json(view(updated, req.user));
  }),
);
router.delete(
  "/posts/:id",
  auth,
  wrap(async (req, res) => {
    const post = await editablePost(req.user, id(req.params.id));
    await db.post.delete({ where: { id: post.id } });
    res.status(204).end();
  }),
);
router.get(
  "/posts/:id/recommendations",
  wrap(async (req, res) => {
    const post = await visiblePost(req.user, id(req.params.id));
    const tags = await db.postTag.findMany({
      where: { postId: post.id },
      select: { tagId: true },
    });
    const candidates = await db.post.findMany({
      where: {
        AND: [
          visibleWhere(req.user),
          {
            id: { not: post.id },
            status: "published",
            visibility: "public",
            tags: { some: { tagId: { in: tags.map((t) => t.tagId) } } },
          },
        ],
      },
      include,
      take: 4,
      orderBy: { date: "desc" },
    });
    res.json(candidates.map((p) => view(p, req.user)));
  }),
);

export default router;

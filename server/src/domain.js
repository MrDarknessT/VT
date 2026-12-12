import { z } from "zod";
import { db } from "./db.js";
import { HttpError } from "./errors.js";
export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      result.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    );
  return result.data;
}
export function id(value) {
  return parse(z.coerce.number().int().positive(), value);
}
export const userView = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  bio: u.bio,
  role: u.role,
  blocked: u.blocked,
});
export const authorView = (u) => ({
  id: u.id,
  name: u.name || u.email.split("@")[0],
});
export function canEdit(user, post) {
  return user && (user.role === "admin" || user.id === post.ownerId);
}
export function visibleWhere(user) {
  const publicPosts = { status: "published", visibility: "public" };
  return user?.role === "admin"
    ? {}
    : user
      ? { OR: [publicPosts, { ownerId: user.id }] }
      : publicPosts;
}
export async function visiblePost(user, postId) {
  const post = await db.post.findFirst({
    where: { AND: [{ id: postId }, visibleWhere(user)] },
  });
  if (!post) throw new HttpError(404, "NOT_FOUND", "Публикация не найдена.");
  return post;
}
export async function editablePost(user, postId) {
  const post = await db.post.findUnique({ where: { id: postId } });
  if (!post) throw new HttpError(404, "NOT_FOUND", "Публикация не найдена.");
  if (!canEdit(user, post))
    throw new HttpError(
      403,
      "FORBIDDEN",
      "Изменять запись может автор или администратор.",
    );
  return post;
}
export const postSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    excerpt: z.string().trim().min(20).max(500),
    content: z.string().trim().min(20).max(30000),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(
        (v) =>
          !Number.isNaN(Date.parse(v)) &&
          new Date(v).toISOString().slice(0, 10) === v,
      ),
    status: z.enum(["draft", "published", "scheduled"]),
    visibility: z.enum(["public", "private"]),
    scheduledAt: z.string().datetime().nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(30)).max(10),
  })
  .strict()
  .refine(
    (v) =>
      v.status !== "scheduled" ||
      (v.scheduledAt && Date.parse(v.scheduledAt) > Date.now()),
    { message: "Выберите будущее время публикации." },
  );
export const commentSchema = z
  .object({ content: z.string().trim().min(1).max(2000) })
  .strict();
export function pagination(query) {
  return parse(
    z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(9),
      q: z.string().max(100).default(""),
      tag: z.string().max(30).default(""),
      mine: z.enum(["true", "false"]).default("false"),
      status: z.enum(["draft", "published", "scheduled"]).optional(),
    }),
    query,
  );
}
export async function publishDue() {
  return db.post.updateMany({
    where: { status: "scheduled", scheduledAt: { lte: new Date() } },
    data: { status: "published", scheduledAt: null },
  });
}

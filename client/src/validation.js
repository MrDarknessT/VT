export function validatePost(v) {
  if (!v.title.trim() || v.title.length > 100)
    return "Заголовок должен содержать от 1 до 100 символов.";
  if (v.excerpt.trim().length < 20 || v.excerpt.length > 500)
    return "Описание должно содержать от 20 до 500 символов.";
  if (v.content.trim().length < 20 || v.content.length > 30000)
    return "Текст должен содержать от 20 до 30000 символов.";
  const tags = v.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (tags.length > 10 || tags.some((t) => t.length > 30))
    return "Не более 10 тегов по 30 символов.";
  if (
    v.status === "scheduled" &&
    (!v.scheduledAt || Date.parse(v.scheduledAt) <= Date.now())
  )
    return "Выберите будущее время публикации.";
  return "";
}

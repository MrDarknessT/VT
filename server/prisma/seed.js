import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "../src/db.js";
if (!process.env.DEMO_PASSWORD || !process.env.ADMIN_PASSWORD)
  throw new Error("Укажите DEMO_PASSWORD и ADMIN_PASSWORD");
const users = [];
for (const [email, name, role, password] of [
  ["artyomkolbashko@gmail.com", "Артём", "admin", process.env.ADMIN_PASSWORD],
  ["test@gmail.com", "Саша", "user", process.env.DEMO_PASSWORD],
]) {
  users.push(
    await db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name,
        role,
        passwordHash: await bcrypt.hash(password, 12),
      },
    }),
  );
}
if (await db.user.count({where:{role:"admin"}}) === 0) await db.user.update({where:{id:users[0].id},data:{role:"admin"}});
const posts = [
  [
    "Наконец убрал провода со стола",
    "В субботу потратил час на кабели под столом. Теперь хотя бы пылесос не цепляется за зарядку.",
    "Всё началось с того, что я опять задел ногой удлинитель. Купил обычные липучки, прикрутил держатель под столешницу и собрал зарядки в одном месте. Красоты из обзоров не получилось, зато на полу теперь пусто. Самое сложное было понять, какой блок питания вообще от старого роутера.",
    ["быт", "железо"],
  ],
  [
    "Маленький скрипт вместо десяти кликов",
    "Сделал себе скрипт для переименования фотографий. Работает за секунду, писал полвечера.",
    "Каждый раз после поездки я вручную раскладывал фото по папкам. В этот раз решил автоматизировать. Первые двадцать минут всё было отлично, потом попалась фотография без даты. В итоге добавил папку «разобрать» и перестал пытаться предусмотреть вообще всё. Если экономить по минуте в неделю, когда-нибудь окупится.",
    ["код", "заметки"],
  ],
  [
    "Вернулся к бумажному блокноту",
    "Задачи опять записываю ручкой. Телефон слишком хорошо умеет отвлекать от того, зачем я его взял.",
    "У меня не новая система продуктивности, просто маленький блокнот рядом с клавиатурой. На день пишу три дела. Иногда делаю одно, иногда забываю открыть блокнот. Но вычёркивать выполненное всё равно приятно. Приложения пока оставил только для встреч и напоминаний.",
    ["заметки", "быт"],
  ],
  [
    "Выходной без обновлений",
    "Планировал переустановить систему, но ушёл гулять. Компьютер пережил это совершенно спокойно.",
    "С утра уже скачал образ, сделал копию документов и даже нашёл флешку. Потом выглянуло солнце, и я передумал. За два часа дошёл до реки, взял кофе и вернулся другим маршрутом. Систему обновил вечером одной командой. Иногда самый полезный апгрейд находится за дверью.",
    ["жизнь", "заметки"],
  ],
];
for (let i = 0; i < posts.length; i++) {
  const [title, excerpt, content, tags] = posts[i];
  if (await db.post.findFirst({ where: { title, ownerId: users[i % 2].id } }))
    continue;
  await db.post.create({
    data: {
      title,
      excerpt,
      content,
      date: "2026-12-12",
      status: "published",
      visibility: "public",
      ownerId: users[i % 2].id,
      tagsJson: JSON.stringify(tags),
      tags: {
        create: tags.map((name) => ({
          tag: { connectOrCreate: { where: { name }, create: { name } } },
        })),
      },
    },
  });
}
const first = await db.post.findFirst({ where: { title: posts[0][0] } });
if (
  first &&
  !(await db.comment.findFirst({
    where: { postId: first.id, userId: users[1].id },
  }))
)
  await db.comment.create({
    data: {
      postId: first.id,
      userId: users[1].id,
      content:
        "Липучки реально удобнее стяжек. Особенно когда надо вытащить один провод.",
    },
  });
await db.$disconnect();
console.log("Демо-данные готовы");

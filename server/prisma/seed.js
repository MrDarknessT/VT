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
if ((await db.user.count({ where: { role: "admin" } })) === 0)
  await db.user.update({ where: { id: users[0].id }, data: { role: "admin" } });
const oldTitles = [
  "Наконец убрал провода со стола",
  "Маленький скрипт вместо десяти кликов",
  "Вернулся к бумажному блокноту",
  "Выходной без обновлений",
];
const posts = [
  [
    "оно заработало. не трогаем",
    "Час искал ошибку в запросе. Сервер, оказывается, был запущен в другой папке.",
    "Смотрю в код: всё правильно. В консоли тоже ничего интересного. Уже полез переустанавливать зависимости.\n\nПотом заметил путь в терминале. Там вообще вчерашняя версия проекта. Закрыл лишнее окно, запустил нужный сервер. Всё работает.\n\nНа сегодня программирования хватит.",
    ["код", "универ"],
  ],
  [
    "у кого тоже 47 вкладок?",
    "Открыл браузер, чтобы посмотреть одну вещь. Теперь не могу найти ту самую вкладку.",
    "Там документация, музыка, три одинаковых поиска и страница, которую «точно потом прочитаю».\n\nРешил закрыть лишнее. Закрыл нужное. Восстановил всё обратно.\n\nЕсли у вас меньше десяти вкладок, расскажите как вы это делаете.",
    ["вопрос", "быт"],
  ],
  [
    "пятница, я тебя ждал",
    "Сдал работу, зашёл за булкой и пошёл домой. Планы на вечер закончились примерно на этом.",
    "Хотел ещё что-нибудь полезное сделать, но сел на диван. Это была ошибка.\n\nДруг зовёт в игру, а я сначала решил «на пять минут» прилечь. Проснулся через два часа.\n\nЗато теперь можно не ставить будильник.",
    ["жизнь", "универ"],
  ],
  [
    "нашёл свой код с первого курса",
    "Переменные a, aa, aaa. Комментарий «тут всё просто». Спасибо, прошлый я, очень помог.",
    "Искал старую лабу и нашёл папку final_final2. Внутри ещё одна final.\n\nСаму программу запустил. Она даже работает, только я уже не понимаю почему.\n\nУдалять не стал. Пусть лежит как напоминание нормально называть файлы.",
    ["код", "универ"],
  ],
];
for (let i = 0; i < posts.length; i++) {
  const [title, excerpt, content, tags] = posts[i];
  const legacy = await db.post.findFirst({
    where: { title: oldTitles[i], ownerId: users[i % 2].id },
  });
  if (legacy) {
    await db.$transaction(async (tx) => {
      await tx.postTag.deleteMany({ where: { postId: legacy.id } });
      await tx.post.update({
        where: { id: legacy.id },
        data: {
          title,
          excerpt,
          content,
          tagsJson: JSON.stringify(tags),
          tags: {
            create: tags.map((name) => ({
              tag: { connectOrCreate: { where: { name }, create: { name } } },
            })),
          },
        },
      });
      await tx.comment.updateMany({
        where: {
          postId: legacy.id,
          content:
            "Липучки реально удобнее стяжек. Особенно когда надо вытащить один провод.",
        },
        data: { content: "у меня так же было, только я порт перепутал" },
      });
    });
  }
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
      content: "у меня так же было, только я порт перепутал",
    },
  });
await db.$disconnect();
console.log("Демо-данные готовы");

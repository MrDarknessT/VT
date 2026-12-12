# Лонгрид? Коротко!

Курсовой проект по варианту 09 группы АС-65. Основа: Express API, Prisma, SQLite и клиент на обычных JavaScript, HTML и CSS из ЛР06. React не используется. Vite нужен для разработки и сборки модульного JavaScript.

## Возможности

Публичная лента с поиском, фильтром тегов и пагинацией. Черновики, предпросмотр, публикация, приватные записи, отложенная публикация. Профиль автора, комментарии с редактированием и удалением, одна переключаемая реакция на пользователя и пост. Рекомендации опубликованных общедоступных постов по общим тегам.

Гость читает только публичные опубликованные записи. Пользователь видит также свои черновики, приватные и запланированные записи. Редактирует и удаляет пост автор или администратор. Администратор видит все записи, управляет тегами, ролями и блокировкой пользователей. Блокировка отзывает refresh-сеансы и запрещает использование ранее выданного access JWT.

## Быстрый запуск Docker

Нужны Node.js 22+ для генератора настроек и Docker Desktop с Linux containers.

```powershell
node scripts/setup.mjs
docker compose up -d --build --wait
```

Сайт: http://localhost:8080. API через тот же адрес: /api. Swagger: http://localhost:8080/docs/. Prometheus: http://localhost:9090. Вся БД создаётся миграциями в именованном томе blog-data. SQLite встроена в процесс сервера: отдельный контейнер СУБД ей не нужен. Сидинг идемпотентный, при повторном запуске не дублирует посты.

Демонстрационные аккаунты: artyomkolbashko@gmail.com (администратор), test@gmail.com (пользователь). Генератор создаёт случайные пароли ADMIN_PASSWORD и DEMO_PASSWORD в локальных .env и server/.env. Смотрите значения у себя; эти файлы исключены из Git. В БД хранятся bcrypt-хеши. Не меняйте пароль в .env с ожиданием, что изменится пароль существующего пользователя: сидинг сохраняет существующие пароли.

```powershell
docker compose logs -f server
docker compose down
```

Остановка сохраняет данные. Удалять том вручную следует только при намерении полностью очистить базу.

## Запуск без контейнеров

Node.js 22+ и npm. Из корня выполните node scripts/setup.mjs. В первом терминале:

```powershell
cd server
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Во втором:

```powershell
cd client
npm ci
npm run dev
```

Клиент: http://localhost:5173, сервер: http://localhost:5174, Swagger: http://localhost:5174/docs/. Vite проксирует /api к серверу. Пример VITE_API_URL находится в client/.env.example. Менять код для запуска не требуется.

## Структура

- client/src/main.js: запуск и выбор экрана.
- client/src/router.js: навигация через History API без перезагрузки.
- client/src/api.js: HTTP-запросы, JWT и восстановление сеанса.
- client/src/ui.js: экранирование текста, карточки, формы, уведомления.
- client/src/views/: лента, пост, редактор с предпросмотром, вход, профиль, админ-панель.
- server/src/routes/: отдельные модули для постов, тегов, комментариев, реакций, профиля и администрирования.
- server/src/domain.js: схемы валидации, правила видимости и редактирования, публикация по расписанию.
- server/src/controllers/auth.js, auth/tokens.js: регистрация, вход, access/refresh JWT и отзыв сеансов.
- server/prisma/: схема, миграции ЛР06 и расширение курсового проекта, демо-данные.
- server/openapi.yaml: спецификация API с 24 операциями и схемами входных данных.
- k8s/: Deployments, Services, Ingress, ConfigMap, пример Secret, PVC и Prometheus.
- .github/workflows/ci.yml: lint, unit/integration, build, Docker build и браузерная проверка.

Сущности: User, Post, Tag, PostTag, Comment, Like, RefreshSession. Ограничение уникальности (postId, userId) не позволяет хранить две реакции одного пользователя на один пост. PostTag связывает посты и теги. Внешние ключи удаляют зависимые данные каскадно.

## Миграция данных ЛР06

Сделайте копию старой базы перед переносом. При остановленном сервере положите копию dev.db из ЛР06 в server/prisma/dev.db этого проекта, затем выполните npm run db:migrate и npm run db:seed. Первые две миграции сохранены. Третья добавляет поля и таблицы, переносит старые JSON-теги в связи и использует старое описание как начальный текст поста. Существующие записи и хеши паролей сохраняются. Если в базе нет администратора, сидинг назначает им демонстрационного пользователя artyomkolbashko@gmail.com. Существующие посты стоит просмотреть и дополнить в редакторе.

## Тесты

```powershell
cd server
npm run lint
npm test
```

Интеграционные тесты создают отдельную временную БД и проверяют JWT, ротацию и выход, приватность, права автора и администратора, комментарии, реакции, рекомендации, расписание, блокировку и валидацию.

```powershell
cd client
npm run lint
npm test
npm run build
npx playwright install chromium
```

После запуска Compose:

```powershell
$env:BASE_URL="http://localhost:8080"
npx playwright test
```

Браузерный сценарий: регистрация, черновик, предпросмотр, публикация, комментарий, реакция, удаление. Для установленного Chrome можно добавить $env:PW_CHANNEL="chrome". В CI используется загружаемый Chromium.

## Kubernetes

Нужен работающий кластер, kubectl, provisioner для PVC и ingress-controller для доступа через Ingress (изолированный Traefik включён в проект). Манифесты используют отдельный namespace shortko. Для SQLite задана одна реплика сервера и стратегия Recreate, чтобы не создавать конкурирующие серверы с локальной БД.

```powershell
node scripts/setup.mjs
node scripts/k8s-secret.mjs
docker compose build
```

Для kind, замените имя кластера своим (в проверенной среде gitops-lab):

```powershell
kind load docker-image shortko-server:local shortko-client:local --name gitops-lab
kubectl apply -f k8s/app.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/monitoring.yaml
kubectl apply -f k8s/ingress-controller.yaml
kubectl -n shortko rollout status deployment/server
kubectl -n shortko rollout status deployment/client
kubectl -n shortko get pods,pvc,services,ingress
```

Secret генерируется локально и не попадает в Git. secret.example.yaml показывает структуру. Для внешнего кластера опубликуйте свои образы в registry и замените image в Deployments. Включённый Traefik смотрит только namespace shortko и аннотацию класса shortko, права ограничены Role этого namespace. Для Ingress добавьте shortko.local в hosts с адресом ingress-controller. Для локальной проверки можно выполнить kubectl -n shortko port-forward service/ingress 8082:8080, открыть http://shortko.local:8082 и выставить CLIENT_ORIGIN=http://shortko.local:8082 в ConfigMap с перезапуском сервера. CLIENT_ORIGIN в ConfigMap должен совпадать с адресом сайта. При HTTPS установите COOKIE_SECURE=true и настройте TLS на Ingress. Значение false используется только для локального HTTP.

Если ingress-controller отсутствует, приложение доступно без установки дополнительных компонентов:

```powershell
kubectl -n shortko patch configmap shortko-config --type merge -p '{"data":{"CLIENT_ORIGIN":"http://localhost:8081"}}'
kubectl -n shortko rollout restart deployment/server
kubectl -n shortko port-forward service/client 8081:8080
```

В этом режиме откройте http://localhost:8081. После смены ConfigMap дождитесь готовности сервера. Для Prometheus: kubectl -n shortko port-forward service/prometheus 9091:9090.

## Безопасность и наблюдаемость

Access JWT на 15 минут хранится в памяти клиента и передаётся в Authorization. Refresh JWT на 7 дней хранится в HttpOnly SameSite=Lax cookie и обновляется с ротацией. В таблице сеансов только SHA-256-хеш refresh. Подпись HS256 проверяется с issuer, audience и типом токена; ключи раздельные и генерируются криптографическим генератором. В продуктивной HTTPS-среде включайте Secure cookie.

Сервер проверяет данные Zod, ограничивает тело JSON до 100 КБ и частоту auth-запросов. CORS и проверка Origin разрешают один настроенный адрес. Helmet ставит заголовки API, а nginx отдельно ставит CSP самого сайта. Пользовательский текст перед innerHTML экранируется, длинные строки переносятся внутри карточек. Секреты и cookie редактируются в структурированных JSON-логах pino-http.

/health/live проверяет процесс, /health/ready проверяет БД. /metrics доступен внутри контейнерной сети. Prometheus собирает длительность HTTP-запросов, число запросов по маршрутам и статусам, показатели памяти и процесса. Примеры запросов:

```promql
up{job="shortko"}
rate(http_request_duration_seconds_count[5m])
histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))
process_resident_memory_bytes
```

Поиск и пагинация выполняются на стороне БД. Индексы по владельцу, статусу, видимости и дате сокращают выборку. Клиент собирается в небольшой статический пакет, assets кэшируются nginx. Отложенные посты проверяются каждые 10 секунд, в том числе при старте сервера.

## Проверка требований

Минимум: 7 моделей, 24 операции OpenAPI, 9 маршрутов клиента, роли user/admin, полный сценарий варианта. Бонусы: расписание, рекомендации, OpenAPI+Swagger, unit/integration/e2e, Docker Compose, Kubernetes с PVC и Secret, GitHub Actions, структурированные логи и Prometheus. Клиент на обычном JS выбран по явному требованию автора вместо рекомендованных в методичке фреймворков. Пояснительная записка и архив не входят в этот этап.

Источники конфигурации: https://docs.docker.com/compose/, https://kubernetes.io/docs/concepts/workloads/controllers/deployment/, https://doc.traefik.io/traefik/reference/install-configuration/providers/kubernetes/kubernetes-ingress/.

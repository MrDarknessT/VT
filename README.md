# Лонгрид? Коротко!

## Запуск в Docker

Нужны Node.js 22+ и запущенный Docker Desktop.

```powershell
node scripts/setup.mjs
docker compose up -d --build --wait
```

Открыть:

- Блог: http://localhost:8080
- Swagger API: http://localhost:8080/docs/
- Prometheus: http://localhost:9090

Демонстрационные аккаунты:

- artyomkolbashko@gmail.com: администратор, пароль ADMIN_PASSWORD в .env.
- test@gmail.com: пользователь, пароль DEMO_PASSWORD в .env.

Настройки и случайные пароли создаются первой командой. Миграции и демо-посты добавляются автоматически. Перезапуск сохраняет данные и пароли существующих аккаунтов.

Остановка: docker compose down.

После изменения ADMIN_PASSWORD или DEMO_PASSWORD в .env примените их к базе: docker compose exec server npm run db:reset-demo-passwords. Для локального запуска выполните npm run db:reset-demo-passwords в server.

## Запуск без Docker

Из корня: node scripts/setup.mjs. Затем в двух терминалах:

```powershell
cd server
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

```powershell
cd client
npm ci
npm run dev
```

Сайт: http://localhost:5173. API: http://localhost:5174/api. Swagger: http://localhost:5174/docs/. Пароли для этого запуска находятся в server/.env.

## Проверки

В server: npm run lint и npm test.
В client: npm run lint, npm test и npm run build.

Браузерные тесты после запуска Docker:

```powershell
cd client
npx playwright install chromium
$env:BASE_URL="http://localhost:8080"
npx playwright test
```

## Kubernetes

Нужен работающий кластер с хранилищем PVC. Из корня проекта:

```powershell
node scripts/setup.mjs
node scripts/k8s-secret.mjs
docker compose build
kind load docker-image shortko-server:local shortko-client:local --name gitops-lab
kubectl apply -f k8s/app.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/monitoring.yaml
kubectl apply -f k8s/ingress-controller.yaml
kubectl -n shortko rollout status deployment/server
kubectl -n shortko rollout status deployment/client
kubectl -n shortko port-forward service/client 8080:8080
```

Замените gitops-lab на имя своего kind-кластера. Для другого кластера загрузите образы в свой registry и измените image в k8s/app.yaml.

Сайт: http://localhost:8080, Swagger: http://localhost:8080/docs/.
В отдельном терминале: kubectl -n shortko port-forward service/prometheus 9091:9090. Метрики: http://localhost:9091, запрос up{job="shortko"} должен вернуть 1.

Для Ingress: добавьте 127.0.0.1 shortko.local в hosts, выставьте CLIENT_ORIGIN=http://shortko.local:8082 в ConfigMap shortko-config, выполните kubectl -n shortko rollout restart deployment/server и kubectl -n shortko port-forward service/ingress 8082:8080. Откройте http://shortko.local:8082.

Проверка: kubectl -n shortko get pods,pvc,services,ingress. Логи: kubectl -n shortko logs deployment/server. Пароли в .env. Для внешнего HTTPS установите соответствующий CLIENT_ORIGIN, COOKIE_SECURE=true и TLS на Ingress.

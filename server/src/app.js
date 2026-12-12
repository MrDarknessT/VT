import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { rateLimit } from "express-rate-limit";
import { Registry, collectDefaultMetrics, Histogram } from "prom-client";
import swaggerUi from "swagger-ui-express";
import { readFileSync } from "node:fs";
import YAML from "yaml";
import { db } from "./db.js";
import authRouter from "./routes/auth.js";
import blogRouter from "./routes/blog.js";
import { optionalAuth } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { HttpError } from "./errors.js";
export const app = express();
const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
export const registry = new Registry();
collectDefaultMetrics({ register: registry });
const duration = new Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration",
  labelNames: ["method", "route", "status"],
  registers: [registry],
});
app.use(
  pinoHttp({
    redact: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers.set-cookie",
    ],
    autoLogging: process.env.NODE_ENV !== "test",
  }),
);
app.use((req, res, next) => {
  const end = duration.startTimer();
  res.on("finish", () =>
    end({
      method: req.method,
      route: req.route?.path || "unmatched",
      status: res.statusCode,
    }),
  );
  next();
});
app.use(helmet());
app.use(
  cors({
    origin: (value, done) => done(null, !value || value === origin),
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use((req, res, next) => {
  if (req.get("Origin") && req.get("Origin") !== origin)
    return next(new HttpError(403, "BAD_ORIGIN", "Источник запроса запрещён."));
  next();
});
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.get("/health/live", (req, res) => res.json({ status: "ok" }));
app.get("/health/ready", async (req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});
app.get("/metrics", async (req, res) =>
  res.type(registry.contentType).send(await registry.metrics()),
);
const document = YAML.parse(
  readFileSync(new URL("../openapi.yaml", import.meta.url), "utf8"),
);
app.get("/openapi.json", (req, res) => res.json(document));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(document));
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    skip: () => process.env.NODE_ENV === "test",
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  authRouter,
);
app.use("/api", optionalAuth, blogRouter);
app.use(notFound);
app.use(errorHandler);

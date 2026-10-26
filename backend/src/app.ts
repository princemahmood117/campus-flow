import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env, isProd } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { globalLimiter } from "./middlewares/rateLimiter.js";
import routes from "./routes/index.js";

const app = express();

if (isProd) app.set("trust proxy", 1); // needed behind Render/Railway/Nginx for correct client IPs

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (!isProd) app.use(morgan("dev"));
app.use(globalLimiter);

app.get("/health", (_req, res) => {
  res.json({ success: true, message: "OK", uptime: process.uptime() });
});

app.use("/api/v1", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
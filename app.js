import createError from "http-errors";
import express from "express";
import logger from "morgan";
import { rateLimit } from "express-rate-limit";
import swaggerUi from "swagger-ui-express";

import fileRouter from "./routes/file.js";
import { FIELD_NAME } from "./configs/multerConfig.js";
import rateLimitConfig from "./configs/rateLimit.js";
import openapi from "./docs/openapi.js";

const app = express();

app.use(logger("dev"));

app.use((req, res, next) => {
  if (req.url.includes("..")) {
    return next(createError(400, "Invalid URL."));
  }
  next();
});

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    endpoints: {
      upload: `POST /file (multipart field: ${FIELD_NAME})`,
      list: "GET /file/:id",
      download: "GET /file/:id/:filename/download",
      docs: "GET /docs",
      spec: "GET /openapi.json",
    },
  });
});

app.get("/openapi.json", (req, res) => res.json(openapi));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use("/file", rateLimit(rateLimitConfig), fileRouter);

// catch 404 and forward to error handler
app.use((req, res, next) => {
  next(createError(404));
});

// error handler
app.use((err, req, res, next) => {
  const body = { error: err.message };
  // stack traces only when explicitly running in development
  if (process.env.NODE_ENV === "development") {
    body.stack = err.stack;
  }
  res.status(err.status || 500).json(body);
});

export default app;

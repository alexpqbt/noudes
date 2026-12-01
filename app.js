import createError from "http-errors";
import express from "express";
import logger from "morgan";
import { rateLimit } from "express-rate-limit";
import { startCleanupJob } from "./jobs/cleanup.job.js";

import fileRouter from "./routes/file.js";

var app = express();

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  if (req.url.includes("..")) {
    return res.status(400).json({ error: "Invalid URL." });
  }
  next();
});

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    endpoints: {
      upload: "POST /file (multipart field: uploaded_file)",
      list: "GET /file/:id",
      download: "GET /file/:id/:filename/download",
    },
  });
});

app.use("/file", rateLimit({ windowMs: 5 * 60 * 1000, limit: 50 }), fileRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// Cron job
startCleanupJob();

// error handler
app.use(function (err, req, res, next) {
  const status = err.status || 500;
  const body = { error: err.message };
  // stack traces only when explicitly running in development
  if (process.env.NODE_ENV === "development") {
    body.stack = err.stack;
  }
  res.status(status).json(body);
});

export default app;

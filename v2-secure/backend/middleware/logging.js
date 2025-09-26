// v2-secure/backend/middleware/logging.js
import { randomUUID } from "crypto";
import logger from "../logger.js";

export function requestId() {
  return (req, res, next) => {
    const rid = req.headers["x-request-id"] || randomUUID();
    req.id = rid;
    res.setHeader("X-Request-Id", rid);
    next();
  };
}

export function requestLogger() {
  return (req, res, next) => {
    const start = Date.now();
    const meta = { id: req.id, method: req.method, url: req.originalUrl || req.url, ip: req.ip };
    let completed = false;

    logger.info({ msg: "req_start", ...meta });

    res.once("finish", () => {
      completed = true;
      const durationMs = Date.now() - start;
      const level =
        res.statusCode >= 500 ? "error" :
        res.statusCode >= 400 ? "warn"  :
        "info";
      logger[level]({
        msg: "req_end",
        ...meta,
        statusCode: res.statusCode,
        durationMs,
      });
    });

    res.once("close", () => {
      // Only log aborted if the response did NOT finish
      if (!completed) {
        const durationMs = Date.now() - start;
        logger.warn({ msg: "req_aborted", ...meta, durationMs });
      }
    });

    next();
  };
}

export function errorHandler(err, req, res, _next) {
  logger.error({
    msg: "unhandled_error",
    reqId: req?.id,
    err: { message: err.message, stack: err.stack }
  });
  // Avoid leaking details to clients
  if (!res.headersSent) res.status(500).json({ error: "server error" });
}

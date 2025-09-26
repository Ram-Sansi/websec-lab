// v2-secure/backend/logger.js
import pino from "pino";

// Simple, safe default. No custom stream/transport.
const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  base: undefined, // do not include pid/hostname
  redact: {
    paths: [
      // common sensitive fields
      'req.headers.authorization',
      'password',
      '*.password',
    ],
    remove: true
  }
});

export default logger;

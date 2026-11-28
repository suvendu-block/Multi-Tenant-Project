
import pino from "pino";

/// pino
// Build the options first and only attach `transport` in non-production:
// with `exactOptionalPropertyTypes: true`, an explicit `transport: undefined`
// is not assignable to the optional property, so a conditional spread is used.
const logger = pino({
  level: process.env.LOG_LEVEL || "info",

  ...(process.env.NODE_ENV !== "production"
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),

  redact: {
    paths: [
      "password",
      "token",
      "authorization",
      "req.headers.authorization",
      "req.headers.cookie",
    ],
    censor: "[REDACTED]",
  },
});

export default logger;

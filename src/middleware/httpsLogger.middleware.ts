import { pinoHttp, stdSerializers } from "pino-http";
import logger from "../config/logger.js";
import {
  type Request,
  type Response,
} from "express";

/// http logger
export const httpLogger = pinoHttp({
  logger,

  // Custom log level determination
  // Assigns "error" level when there's an error, otherwise uses the default
  customLogLevel: (_req: Request, res: Response, err?: Error) => {
    if (err) {
      return "error";
    }
    if (res.statusCode >= 500) {
      return "error";
    }
    if (res.statusCode >= 400) {
      return "warn";
    }
    return "info";
  },

  // Redact sensitive data
  redact: {
    paths: ["password", "token", "authorization", "req.headers.cookie"],
    censor: "[REDACTED]",
  },

  // Serialize request/response for better logs
  serializers: {
    req: stdSerializers.req,
    res: stdSerializers.res,
  },
});

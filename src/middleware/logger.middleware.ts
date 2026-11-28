import { pinoHttp } from "pino-http";
import logger from "../config/logger.js";

// request logger using pino-http for consistent structured logging
export const requestLogger = pinoHttp({
  logger,
});

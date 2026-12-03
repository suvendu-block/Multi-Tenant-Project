import express from "express";
import helmet from "helmet";
import cors from "cors";
import hpp from "hpp";

import userRoutes from "./routes/user.routes.js";

import { globalLimiter } from "./middleware/rateLimiting.middleware.js";
import { httpLogger } from "./middleware/httpsLogger.middleware.js";
import { notFound } from "./middleware/notfound.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import organizationRoutes from "./routes/organation.routes.js";
import invitationRoutes from "./routes/invitation.routes.js";
import invitationMemberRoutes from "./routes/invitationMember.routes.js";
import projectRoutes from "./routes/projects.routes.js";
import taskRoutes from "./routes/task.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import activityRoutes from "./routes/activity.routes.js";
import mentionRoutes from "./routes/mention.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import attachmentRoutes from "./routes/attachment.routes.js";




const app = express();



// Security
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL,
}));



// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));




// NOTE: No cookie-parser and no global CSRF middleware here.
// This app authenticates via JWT in the Authorization header (see user.middleware.ts),
// not via cookies. Browsers do not auto-send Authorization headers, so CSRF is not a risk.
// If you switch to cookie-based sessions later, add cookie-parser and
// doubleCsrfProtection from ./middleware/csrf-csrf.ts here or per-route.

// Global middleware
app.use(hpp());
app.use(globalLimiter);

/// HTTP request logger (pino-http) - logs method, URL, status, response time
app.use(httpLogger);




// Routes
app.use("/api/users", userRoutes);
app.use("/api/organizations", organizationRoutes);
app.use("/api", invitationRoutes);
app.use("/api",invitationMemberRoutes)
app.use("/api/projects", projectRoutes);
app.use("/api", taskRoutes);
app.use("/api", commentRoutes);
app.use("/api", activityRoutes);
app.use("/api", mentionRoutes);
app.use("/api", notificationRoutes);
app.use("/api", analyticsRoutes);
app.use("/api", attachmentRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;

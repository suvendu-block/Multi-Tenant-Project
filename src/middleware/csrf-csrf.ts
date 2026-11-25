
import { doubleCsrf } from "csrf-csrf";

const isProduction = process.env.NODE_ENV === "production";

// Fail fast if the CSRF secret is missing. CSRF needs a secret to sign tokens.
if (!process.env.CSRF_SECRET) {
  throw new Error("CSRF_SECRET is not configured");
}

// This file sets up CSRF protection using the "Double Submit Cookie" pattern.
// It exports a ready-to-use doubleCsrfProtection middleware and a generateCsrfToken helper.
// NOTE: This is NOT wired into routes yet because this app uses JWT in the
// Authorization header (not cookie sessions), so CSRF is not required.
// If you later switch to cookie-based sessions, import doubleCsrfProtection here
// and add it to state-changing routes (e.g. login, deleteUser).
export const {
  generateCsrfToken,
  doubleCsrfProtection,
} = doubleCsrf({
  // Secret used to sign/verify CSRF tokens. Must be set in .env
  getSecret: () => process.env.CSRF_SECRET!,

  // Identify the client/session so a stolen token is scoped to one caller.
  getSessionIdentifier: (req) => req.ip ?? "anonymous",

  // Cookie name: __Host- prefix in production requires secure + path "/" + no domain.
  cookieName: isProduction ? "__Host-csrf" : "csrf",

  cookieOptions: {
    httpOnly: true, // JS cannot read this cookie (protects against XSS theft)
    secure: isProduction, // HTTPS only in production
    sameSite: "lax", // Send cookie on same-site requests only
    path: "/", // Available site-wide
  },

  // Read the CSRF token the client sends back in the x-csrf-token header.
  getCsrfTokenFromRequest: (req) => req.headers["x-csrf-token"] ?? null,

  size: 64, // Token length in bytes
});

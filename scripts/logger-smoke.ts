/**
 * Smoke test for the pino logging setup.
 *
 * Asserts that src/config/logger.ts behaves the way it is configured to:
 *
 *   1. the logger actually writes output
 *   2. the pino-pretty transport is loaded outside production
 *   3. redact.paths censors sensitive values (and the secret never leaks)
 *   4. LOG_LEVEL is honoured
 *   5. production emits NDJSON instead of pretty output
 *   6. pino-http logs exactly once per request
 *
 * Every one of those depends on process.env at module load, and
 * src/config/logger.ts is a module singleton cached per process, so each case
 * runs in its own child process spawned with its own environment.
 *
 * Usage:  npm run smoke:logger        (or: npx tsx scripts/logger-smoke.ts)
 * Exit:   0 when every check passes, 1 otherwise.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);

/** pino-pretty writes from a worker thread, so give it time to flush before exiting. */
const FLUSH_DELAY_MS = 750;

/** Hard ceiling per child so a wedged worker can never hang the run. */
const CHILD_TIMEOUT_MS = 20_000;

/** Never logged in clear text if redaction is working. */
const SECRET = "super-secret-token";

type Mode = "config" | "level" | "production" | "http";

type Check = { name: string; passed: boolean; detail: string };

type ChildResult = { code: number | null; output: string };

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const stripAnsi = (text: string): string => text.replace(/\u001b\[[0-9;]*m/g, "");

const countMatches = (text: string, pattern: RegExp): number =>
  (text.match(pattern) ?? []).length;

/** True when at least one line is a pino NDJSON record ({"level":30,...}). */
function hasJsonLogLine(text: string): boolean {
  return text.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) return false;
    try {
      const parsed = JSON.parse(trimmed) as { level?: unknown };
      return typeof parsed.level === "number";
    } catch {
      return false;
    }
  });
}

//  child

async function runHttpProbe(): Promise<void> {
  const { httpLogger } = await import("../src/middleware/httpsLogger.middleware.js");

  const server = createServer((req, res) => {
    httpLogger(req as any, res as any);
    res.statusCode = 200;
    res.setHeader("content-type", "application/json");
    res.end('{"ok":true}');
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  try {
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new Error("probe server has no TCP address");
    }
    const response = await fetch(`http://127.0.0.1:${address.port}/ping`);
    if (!response.ok) {
      throw new Error(`probe request returned ${response.status}`);
    }
  } finally {
    server.close();
  }
}

async function runChild(mode: Mode): Promise<void> {
  const { default: logger } = await import("../src/config/logger.js");

  if (mode === "http") {
    await runHttpProbe();
  } else if (mode === "config") {
    logger.info({ authorization: `Bearer ${SECRET}` }, "CONFIG_PROBE");
  } else if (mode === "level") {
    logger.info("LEVEL_PROBE_INFO");
    logger.error("LEVEL_PROBE_ERROR");
  } else if (mode === "production") {
    logger.info({ probe: true }, "PRODUCTION_PROBE");
  } else {
    throw new Error(`unknown child mode: ${String(mode)}`);
  }

  logger.flush?.();
  await delay(FLUSH_DELAY_MS);
}

//  parent

function runChildProcess(
  mode: Mode,
  overrides: Record<string, string | undefined>,
): Promise<ChildResult> {
  return new Promise((resolve) => {
    const env: Record<string, string | undefined> = { ...process.env };
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }

    const child = spawn(process.execPath, ["--import", "tsx", SELF, "--child", mode], {
      env,
    });

    let output = "";
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (result: ChildResult): void => {
      if (settled) return;
      settled = true;
      if (timer !== undefined) clearTimeout(timer);
      resolve(result);
    };

    timer = setTimeout(() => {
      child.kill();
      finish({
        code: -1,
        output: `${output}\n[smoke] child "${mode}" timed out after ${CHILD_TIMEOUT_MS}ms`,
      });
    }, CHILD_TIMEOUT_MS);

    child.stdout?.on("data", (chunk: unknown) => {
      output += String(chunk);
    });
    child.stderr?.on("data", (chunk: unknown) => {
      output += String(chunk);
    });
    child.on("error", (error) => {
      finish({ code: -1, output: `${output}\n[smoke] spawn failed: ${error.message}` });
    });
    child.on("close", (code) => finish({ code, output }));
  });
}

async function runChecks(): Promise<void> {
  const checks: Check[] = [];
  const outputs = new Map<Mode, string>();

  const check = (name: string, passed: boolean, detail = ""): void => {
    checks.push({ name, passed, detail });
  };

  const run = async (
    mode: Mode,
    overrides: Record<string, string | undefined>,
  ): Promise<ChildResult> => {
    const result = await runChildProcess(mode, overrides);
    outputs.set(mode, result.output);
    return result;
  };

  //  logger writes, pretty transport active, redaction applied.
  const config = await run("config", { NODE_ENV: undefined, LOG_LEVEL: "info" });
  const configOut = stripAnsi(config.output);
  check("child process exits cleanly", config.code === 0, `exit code ${config.code}`);
  check("logger writes output", configOut.includes("CONFIG_PROBE"));
  check(
    "pino-pretty transport loaded outside production",
    /\bINFO\b/.test(configOut) && !configOut.includes('{"level"'),
  );
  check("redact.paths censors `authorization`", configOut.includes("[REDACTED]"));
  check(
    "censored secret never reaches the log",
    !configOut.includes(SECRET),
    configOut.includes(SECRET) ? "secret found in output" : "",
  );

  //  LOG_LEVEL is honoured.
  const level = await run("level", { NODE_ENV: undefined, LOG_LEVEL: "error" });
  const levelOut = stripAnsi(level.output);
  check(
    "LOG_LEVEL=error still logs errors",
    levelOut.includes("LEVEL_PROBE_ERROR"),
    `exit code ${level.code}`,
  );
  check("LOG_LEVEL=error suppresses info", !levelOut.includes("LEVEL_PROBE_INFO"));

  // production switches to NDJSON and drops pino-pretty.
  const prod = await run("production", { NODE_ENV: "production", LOG_LEVEL: "info" });
  const prodOut = stripAnsi(prod.output);
  check(
    "production emits NDJSON",
    hasJsonLogLine(prodOut),
    `exit code ${prod.code}`,
  );
  check("production bypasses pino-pretty", !/\bINFO:/.test(prodOut));
  check("production message present", prodOut.includes("PRODUCTION_PROBE"));

  // pino-http logs exactly one entry per request (guards the double-logging bug).
  const http = await run("http", { NODE_ENV: undefined, LOG_LEVEL: "info" });
  const httpOut = stripAnsi(http.output);
  const completed = countMatches(httpOut, /request completed/g);
  check(
    "pino-http logs exactly once per request",
    completed === 1,
    `saw ${completed} entries, exit code ${http.code}`,
  );

  // Report
  console.log("\npino smoke test\n");
  for (const item of checks) {
    const suffix = item.detail ? `  (${item.detail})` : "";
    console.log(`  ${item.passed ? "PASS" : "FAIL"}  ${item.name}${suffix}`);
  }

  const failed = checks.filter((item) => !item.passed);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);

  if (failed.length > 0) {
    for (const [mode, output] of outputs) {
      const used = failed.some((item) => item.detail.includes(`"${mode}"`));
      if (!used && mode !== "config") continue;
      console.log(`\n---- captured output: ${mode} ----\n${output}`);
    }
  }

  console.log("");
  process.exit(failed.length > 0 ? 1 : 0);
}

// entry

if (process.argv.includes("--child")) {
  const mode = process.argv[process.argv.indexOf("--child") + 1] as Mode | undefined;
  if (mode === undefined) {
    console.error("[smoke] missing --child <mode>");
    process.exit(2);
  }
  try {
    await runChild(mode);
    process.exit(0);
  } catch (error) {
    console.error("[smoke] child failed:", error);
    process.exit(1);
  }
}

await runChecks();

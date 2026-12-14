/**
 * Structured JSON logger for ops / issue investigation (Docker stdout).
 *
 * Use this for runtime signal (errors, warnings, notable events).
 * Use Admin → Audit trail for who did what to business data.
 *
 * View live: `docker compose logs -f web`
 * Optional Axiom: set AXIOM_TOKEN + AXIOM_DATASET, then
 *   `docker compose --profile axiom up -d`
 * Level: LOG_LEVEL=debug|info|warn|error (default info)
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

type LogFields = Record<string, unknown>;

function levelEnabled(level: LogLevel): boolean {
  const configured = (process.env.LOG_LEVEL ?? "info").toLowerCase();
  const order: LogLevel[] = ["debug", "info", "warn", "error"];
  const min = order.includes(configured as LogLevel) ? (configured as LogLevel) : "info";
  return order.indexOf(level) >= order.indexOf(min);
}

function write(level: LogLevel, message: string, fields?: LogFields) {
  if (!levelEnabled(level)) return;
  const entry = {
    ts: new Date().toISOString(),
    level,
    msg: message,
    ...(fields ?? {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (message: string, fields?: LogFields) => write("debug", message, fields),
  info: (message: string, fields?: LogFields) => write("info", message, fields),
  warn: (message: string, fields?: LogFields) => write("warn", message, fields),
  error: (message: string, fields?: LogFields) => write("error", message, fields),
};

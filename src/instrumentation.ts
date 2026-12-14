/**
 * Next.js instrumentation: surface request failures in structured stdout logs
 * for Docker / ops investigation. Business mutations stay in AuditLog.
 */
import { logger } from "@/services/logger";

export async function register() {
  // Reserved for future Node-only hooks.
}

type RequestErrorContext = {
  routerKind?: string;
  routePath?: string;
  routeType?: string;
  renderSource?: string;
  path?: string;
};

export async function onRequestError(
  error: { digest?: string } & Error,
  request: {
    path: string;
    method: string;
    headers: { get(name: string): string | null | undefined };
  },
  context: RequestErrorContext,
) {
  logger.error("request.failed", {
    method: request.method,
    path: request.path || context.path || "/",
    route: context.routePath ?? null,
    routerKind: context.routerKind ?? null,
    routeType: context.routeType ?? null,
    renderSource: context.renderSource ?? null,
    requestId: request.headers.get("x-request-id") ?? null,
    digest: error?.digest ?? null,
    errorName: error?.name ?? "Error",
    errorMessage: error?.message ?? String(error),
    stack: error?.stack ?? null,
  });
}

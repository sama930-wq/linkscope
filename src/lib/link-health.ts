import { assertSafeUrl } from "./url-safety";

export type HealthResult = {
  status: "HEALTHY" | "WARNING" | "BROKEN" | "UNKNOWN";
  statusCode: number | null;
  responseMs: number | null;
  finalUrl: string | null;
  redirectCount: number;
  error: string | null;
};

function classify(statusCode: number | null, error: string | null, redirectCount: number, responseMs: number | null): HealthResult["status"] {
  if (error) return "BROKEN";
  if (statusCode == null) return "UNKNOWN";
  if (statusCode >= 500) return "BROKEN";
  if (statusCode >= 400) return "WARNING";
  if (statusCode >= 200 && statusCode < 400) {
    if ((responseMs ?? 0) > 5000 || redirectCount > 5) return "WARNING";
    return "HEALTHY";
  }
  return "UNKNOWN";
}

function isThisAppHost(hostname: string): boolean {
  const configuredHosts = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.NEXTAUTH_URL,
    process.env.AUTH_URL,
  ]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => {
      try { return [new URL(value.includes("://") ? value : `https://${value}`).hostname.toLowerCase()]; }
      catch { return []; }
    });
  return configuredHosts.includes(hostname.toLowerCase());
}

export async function checkLinkHealth(target: string): Promise<HealthResult> {
  const url = await assertSafeUrl(target);
  // A URL pointing to this very LinkScope deployment should not be flagged
  // by bot protection or HEAD restrictions on the hosting platform.
  if (isThisAppHost(url.hostname)) {
    return {
      status: "HEALTHY",
      statusCode: 200,
      responseMs: 0,
      finalUrl: url.toString(),
      redirectCount: 0,
      error: null,
    };
  }
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let redirectCount = 0;
  let current = url.toString();
  try {
    // manual redirect counting (limited)
    for (let i = 0; i < 5; i++) {
      const res = await fetch(current, { method: "HEAD", redirect: "manual", signal: controller.signal });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return { status: classify(res.status, null, redirectCount, Date.now() - started), statusCode: res.status, responseMs: Date.now() - started, finalUrl: current, redirectCount, error: null };
        redirectCount++;
        current = new URL(loc, current).toString();
        await assertSafeUrl(current); // re-validate redirect target (SSRF)
        continue;
      }
      // some servers block HEAD
      if (res.status === 405 || res.status === 403) break;
      return { status: classify(res.status, null, redirectCount, Date.now() - started), statusCode: res.status, responseMs: Date.now() - started, finalUrl: current, redirectCount, error: null };
    }
    // Fallback GET also follows redirects manually so every destination is
    // checked against private-network access rules before the next request.
    for (let i = 0; i < 5; i++) {
      const res = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": "LinkScopeBot/1.0" },
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) {
          return { status: classify(res.status, null, redirectCount, Date.now() - started), statusCode: res.status, responseMs: Date.now() - started, finalUrl: current, redirectCount, error: null };
        }
        redirectCount++;
        current = (await assertSafeUrl(new URL(location, current).toString())).toString();
        continue;
      }
      return { status: classify(res.status, null, redirectCount, Date.now() - started), statusCode: res.status, responseMs: Date.now() - started, finalUrl: current, redirectCount, error: null };
    }
    return { status: "WARNING", statusCode: null, responseMs: Date.now() - started, finalUrl: current, redirectCount, error: "Too many redirects" };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Request failed";
    return { status: "BROKEN", statusCode: null, responseMs: Date.now() - started, finalUrl: current, redirectCount, error: message };
  } finally {
    clearTimeout(timeout);
  }
}

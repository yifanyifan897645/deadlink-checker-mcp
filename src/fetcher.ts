/**
 * HTTP fetcher with HEAD-first strategy, timeout, and retry.
 */

const USER_AGENT = "DeadlinkChecker-MCP/0.1 (https://github.com/yifanyifan897645/deadlink-checker-mcp)";
const DEFAULT_TIMEOUT = 10_000;

export interface LinkCheckResult {
  url: string;
  status: number;
  statusText: string;
  ok: boolean;
  redirectTo?: string;
  responseTime: number;
  error?: string;
  location?: string; // page where the link was found
}

export interface PageFetchResult {
  html: string;
  finalUrl: string;
  status: number;
}

/**
 * Check a single URL: HEAD first, fallback to GET on failure.
 * Retries once on network error.
 */
export async function checkLink(
  url: string,
  location?: string,
  timeoutMs = DEFAULT_TIMEOUT
): Promise<LinkCheckResult> {
  // Try HEAD first
  let result = await singleRequest(url, "HEAD", timeoutMs);

  // Some servers reject HEAD — fallback to GET
  if (!result.ok && result.status === 405) {
    result = await singleRequest(url, "GET", timeoutMs);
  }

  // Retry once on network/timeout error (status 0)
  if (result.status === 0) {
    result = await singleRequest(url, "GET", timeoutMs);
  }

  return {
    ...result,
    location,
  };
}

async function singleRequest(
  url: string,
  method: "HEAD" | "GET",
  timeoutMs: number
): Promise<Omit<LinkCheckResult, "location">> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,*/*",
      },
    });

    const elapsed = Date.now() - start;

    // If GET, consume body to free resources
    if (method === "GET") {
      await response.text().catch(() => {});
    }

    return {
      url,
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      redirectTo: response.redirected ? response.url : undefined,
      responseTime: elapsed,
    };
  } catch (err: any) {
    const elapsed = Date.now() - start;
    return {
      url,
      status: 0,
      statusText: "Error",
      ok: false,
      responseTime: elapsed,
      error: err.name === "AbortError" ? "timeout" : err.message,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch a full page (for HTML parsing).
 */
export async function fetchPage(
  url: string,
  timeoutMs = 15_000
): Promise<PageFetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,*/*",
      },
    });

    const html = await response.text();
    return {
      html,
      finalUrl: response.url,
      status: response.status,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Check links in parallel batches.
 */
export async function checkLinksBatch(
  links: Array<{ url: string; location: string }>,
  batchSize = 10,
  timeoutMs = DEFAULT_TIMEOUT
): Promise<LinkCheckResult[]> {
  const results: LinkCheckResult[] = [];

  for (let i = 0; i < links.length; i += batchSize) {
    const batch = links.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((link) => checkLink(link.url, link.location, timeoutMs))
    );
    results.push(...batchResults);
  }

  return results;
}

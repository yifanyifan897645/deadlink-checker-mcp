/**
 * HTTP fetcher with HEAD-first strategy, timeout, and retry.
 */
export interface LinkCheckResult {
    url: string;
    status: number;
    statusText: string;
    ok: boolean;
    redirectTo?: string;
    responseTime: number;
    error?: string;
    location?: string;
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
export declare function checkLink(url: string, location?: string, timeoutMs?: number): Promise<LinkCheckResult>;
/**
 * Fetch a full page (for HTML parsing).
 */
export declare function fetchPage(url: string, timeoutMs?: number): Promise<PageFetchResult>;
/**
 * Check links in parallel batches.
 */
export declare function checkLinksBatch(links: Array<{
    url: string;
    location: string;
}>, batchSize?: number, timeoutMs?: number): Promise<LinkCheckResult[]>;

/**
 * Core scanning logic: check_links, deep_scan, check_sitemap.
 */
import { type LinkCheckResult } from "./fetcher.js";
export interface ScanResult {
    url: string;
    totalLinksFound: number;
    totalChecked: number;
    broken: LinkCheckResult[];
    redirects: LinkCheckResult[];
    healthy: number;
    timeouts: LinkCheckResult[];
    summary: string;
    truncated: boolean;
    truncatedMessage?: string;
}
/**
 * check_links — check all links on a single page.
 */
export declare function checkLinks(url: string, isPro?: boolean): Promise<ScanResult>;
/**
 * deep_scan — recursively crawl internal links and check all found links.
 */
export declare function deepScan(url: string, depth: number, isPro?: boolean): Promise<ScanResult>;
/**
 * check_sitemap — fetch sitemap.xml and check all URLs.
 */
export declare function checkSitemap(sitemapUrl: string, isPro?: boolean): Promise<ScanResult>;
/**
 * Format scan result as text output with optional pro tip.
 */
export declare function formatResult(result: ScanResult, isPro?: boolean): string;
/**
 * Format scan result as CSV (Pro only).
 */
export declare function formatCsv(result: ScanResult): string;

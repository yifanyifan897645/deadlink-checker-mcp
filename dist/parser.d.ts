/**
 * HTML parser — extract links and sitemap URLs using regex (no deps).
 */
/**
 * Extract all href links from HTML, resolved against baseUrl.
 * Filters out javascript:, mailto:, tel:, data:, and fragment-only links.
 */
export declare function extractLinks(html: string, baseUrl: string): string[];
/**
 * Extract only internal links (same origin).
 */
export declare function extractInternalLinks(html: string, baseUrl: string): string[];
/**
 * Parse sitemap.xml and extract all <loc> URLs.
 * Handles both regular sitemaps and sitemap index files.
 */
export declare function parseSitemap(xml: string): {
    urls: string[];
    sitemapIndexUrls: string[];
};

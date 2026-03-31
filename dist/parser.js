/**
 * HTML parser — extract links and sitemap URLs using regex (no deps).
 */
/**
 * Extract all href links from HTML, resolved against baseUrl.
 * Filters out javascript:, mailto:, tel:, data:, and fragment-only links.
 */
export function extractLinks(html, baseUrl) {
    const regex = /href=["']([^"'#][^"']*)["']/gi;
    const links = new Set();
    let match;
    while ((match = regex.exec(html)) !== null) {
        const raw = match[1].trim();
        // Skip non-HTTP schemes
        if (/^(javascript|mailto|tel|data):/i.test(raw))
            continue;
        try {
            const resolved = new URL(raw, baseUrl).href;
            links.add(resolved);
        }
        catch {
            // skip invalid URLs
        }
    }
    return [...links];
}
/**
 * Extract only internal links (same origin).
 */
export function extractInternalLinks(html, baseUrl) {
    const all = extractLinks(html, baseUrl);
    const origin = new URL(baseUrl).origin;
    return all.filter((link) => {
        try {
            return new URL(link).origin === origin;
        }
        catch {
            return false;
        }
    });
}
/**
 * Parse sitemap.xml and extract all <loc> URLs.
 * Handles both regular sitemaps and sitemap index files.
 */
export function parseSitemap(xml) {
    const urls = [];
    const sitemapIndexUrls = [];
    // Check if it's a sitemap index
    const isSitemapIndex = /<sitemapindex/i.test(xml);
    if (isSitemapIndex) {
        // Extract <sitemap><loc>...</loc></sitemap>
        const regex = /<sitemap[^>]*>[\s\S]*?<loc>\s*(.*?)\s*<\/loc>[\s\S]*?<\/sitemap>/gi;
        let match;
        while ((match = regex.exec(xml)) !== null) {
            sitemapIndexUrls.push(match[1].trim());
        }
    }
    // Extract all <loc> URLs (works for both regular and index sitemaps)
    const locRegex = /<loc>\s*(.*?)\s*<\/loc>/gi;
    let locMatch;
    while ((locMatch = locRegex.exec(xml)) !== null) {
        const url = locMatch[1].trim();
        if (!sitemapIndexUrls.includes(url)) {
            urls.push(url);
        }
    }
    return { urls, sitemapIndexUrls };
}

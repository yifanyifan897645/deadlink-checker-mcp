/**
 * Core scanning logic: check_links, deep_scan, check_sitemap.
 */
import { checkLinksBatch, fetchPage } from "./fetcher.js";
import { extractLinks, extractInternalLinks, parseSitemap } from "./parser.js";
const FREE_LINK_LIMIT = 30;
const FREE_DEPTH_LIMIT = 1;
const PRO_TIP = `
\n---
💡 Free version: 30 links per scan. Need more?
   Get Pro (unlimited links + CSV export): https://mbd.pub/o/bread/YZWclJhxaA==
   Or visit: https://ifdian.net/a/yifan897645`;
function categorizResults(results) {
    const broken = [];
    const redirects = [];
    const timeouts = [];
    let healthy = 0;
    for (const r of results) {
        if (r.error === "timeout") {
            timeouts.push(r);
        }
        else if (!r.ok) {
            broken.push(r);
        }
        else if (r.redirectTo) {
            redirects.push(r);
            healthy++;
        }
        else {
            healthy++;
        }
    }
    return { broken, redirects, timeouts, healthy };
}
/**
 * check_links — check all links on a single page.
 */
export async function checkLinks(url, isPro = false) {
    const page = await fetchPage(url);
    const allLinks = extractLinks(page.html, page.finalUrl);
    const unique = [...new Set(allLinks)];
    const limit = isPro ? unique.length : Math.min(unique.length, FREE_LINK_LIMIT);
    const truncated = !isPro && unique.length > FREE_LINK_LIMIT;
    const toCheck = unique.slice(0, limit).map((u) => ({ url: u, location: page.finalUrl }));
    const results = await checkLinksBatch(toCheck);
    const { broken, redirects, timeouts, healthy } = categorizResults(results);
    const summary = broken.length === 0 && timeouts.length === 0
        ? `All ${limit} links are healthy.`
        : `Found ${broken.length} broken link(s) and ${timeouts.length} timeout(s) out of ${limit} checked.`;
    return {
        url: page.finalUrl,
        totalLinksFound: unique.length,
        totalChecked: limit,
        broken,
        redirects,
        healthy,
        timeouts,
        summary,
        truncated,
        truncatedMessage: truncated
            ? `Checked ${FREE_LINK_LIMIT} of ${unique.length} links (free limit).`
            : undefined,
    };
}
/**
 * deep_scan — recursively crawl internal links and check all found links.
 */
export async function deepScan(url, depth, isPro = false) {
    const maxDepth = isPro ? Math.min(depth, 3) : Math.min(depth, FREE_DEPTH_LIMIT);
    const limit = isPro ? Infinity : FREE_LINK_LIMIT;
    const visited = new Set();
    const allFoundLinks = [];
    const pagesToCrawl = [{ url, depth: 0 }];
    // BFS crawl
    while (pagesToCrawl.length > 0) {
        const current = pagesToCrawl.shift();
        if (visited.has(current.url))
            continue;
        visited.add(current.url);
        try {
            const page = await fetchPage(current.url);
            const pageLinks = extractLinks(page.html, page.finalUrl);
            for (const link of pageLinks) {
                if (!allFoundLinks.some((l) => l.url === link)) {
                    allFoundLinks.push({ url: link, location: page.finalUrl });
                }
            }
            // Queue internal links for deeper crawling
            if (current.depth < maxDepth) {
                const internalLinks = extractInternalLinks(page.html, page.finalUrl);
                for (const iLink of internalLinks) {
                    if (!visited.has(iLink)) {
                        pagesToCrawl.push({ url: iLink, depth: current.depth + 1 });
                    }
                }
            }
        }
        catch {
            // Skip pages that fail to load
        }
        // Stop if we have enough links (avoid unbounded crawl)
        if (!isPro && allFoundLinks.length >= FREE_LINK_LIMIT)
            break;
        if (allFoundLinks.length >= 500)
            break; // hard cap even for pro
    }
    // Deduplicate
    const uniqueMap = new Map();
    for (const l of allFoundLinks) {
        if (!uniqueMap.has(l.url)) {
            uniqueMap.set(l.url, l.location);
        }
    }
    const uniqueLinks = [...uniqueMap.entries()].map(([u, loc]) => ({ url: u, location: loc }));
    const checkLimit = isPro ? uniqueLinks.length : Math.min(uniqueLinks.length, FREE_LINK_LIMIT);
    const truncated = !isPro && uniqueLinks.length > FREE_LINK_LIMIT;
    const toCheck = uniqueLinks.slice(0, checkLimit);
    const results = await checkLinksBatch(toCheck);
    const { broken, redirects, timeouts, healthy } = categorizResults(results);
    const summary = `Crawled ${visited.size} page(s), found ${uniqueLinks.length} unique links. ${broken.length} broken, ${timeouts.length} timeouts.`;
    return {
        url,
        totalLinksFound: uniqueLinks.length,
        totalChecked: checkLimit,
        broken,
        redirects,
        healthy,
        timeouts,
        summary,
        truncated,
        truncatedMessage: truncated
            ? `Checked ${FREE_LINK_LIMIT} of ${uniqueLinks.length} links (free limit). Depth limited to ${FREE_DEPTH_LIMIT} (free).`
            : undefined,
    };
}
/**
 * check_sitemap — fetch sitemap.xml and check all URLs.
 */
export async function checkSitemap(sitemapUrl, isPro = false) {
    const page = await fetchPage(sitemapUrl);
    const { urls, sitemapIndexUrls } = parseSitemap(page.html);
    // If sitemap index, fetch child sitemaps too
    let allUrls = [...urls];
    for (const childUrl of sitemapIndexUrls.slice(0, 5)) {
        try {
            const childPage = await fetchPage(childUrl);
            const childResult = parseSitemap(childPage.html);
            allUrls.push(...childResult.urls);
        }
        catch {
            // skip failed child sitemaps
        }
    }
    // Deduplicate
    const unique = [...new Set(allUrls)];
    const limit = isPro ? unique.length : Math.min(unique.length, FREE_LINK_LIMIT);
    const truncated = !isPro && unique.length > FREE_LINK_LIMIT;
    const toCheck = unique.slice(0, limit).map((u) => ({ url: u, location: sitemapUrl }));
    const results = await checkLinksBatch(toCheck);
    const { broken, redirects, timeouts, healthy } = categorizResults(results);
    const summary = `Sitemap has ${unique.length} URLs. ${broken.length} broken, ${timeouts.length} timeouts out of ${limit} checked.`;
    return {
        url: sitemapUrl,
        totalLinksFound: unique.length,
        totalChecked: limit,
        broken,
        redirects,
        healthy,
        timeouts,
        summary,
        truncated,
        truncatedMessage: truncated
            ? `Checked ${FREE_LINK_LIMIT} of ${unique.length} URLs (free limit).`
            : undefined,
    };
}
/**
 * Format scan result as text output with optional pro tip.
 */
export function formatResult(result, isPro = false) {
    let output = JSON.stringify(result, null, 2);
    if (!isPro) {
        output += PRO_TIP;
    }
    return output;
}
/**
 * Format scan result as CSV (Pro only).
 */
export function formatCsv(result) {
    const lines = ["url,status,statusText,redirectTo,responseTime,location,category"];
    const allResults = [
        ...result.broken.map((r) => ({ ...r, category: "broken" })),
        ...result.redirects.map((r) => ({ ...r, category: "redirect" })),
        ...result.timeouts.map((r) => ({ ...r, category: "timeout" })),
    ];
    for (const r of allResults) {
        const row = [
            csvEscape(r.url),
            r.status,
            csvEscape(r.statusText),
            csvEscape(r.redirectTo || ""),
            r.responseTime,
            csvEscape(r.location || ""),
            r.category,
        ].join(",");
        lines.push(row);
    }
    return lines.join("\n");
}
function csvEscape(s) {
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
        return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
}

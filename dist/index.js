#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { checkLinks, deepScan, checkSitemap, formatResult, formatCsv } from "./scanner.js";
const server = new McpServer({
    name: "deadlink-checker",
    version: "0.1.0",
});
// Tool 1: check_links — check all links on a single page
server.tool("check_links", "Check all links on a webpage for broken URLs (404s), redirects (301/302), and timeouts. Returns status, response time, and location for each link.", {
    url: z.string().url().describe("The webpage URL to scan for links"),
    format: z
        .enum(["json", "csv"])
        .optional()
        .default("json")
        .describe("Output format: json (default) or csv (Pro only)"),
}, async ({ url, format }) => {
    const result = await checkLinks(url);
    if (format === "csv") {
        return {
            content: [
                {
                    type: "text",
                    text: formatCsv(result) +
                        "\n\n---\n💡 CSV export is a Pro feature. Get Pro: https://mbd.pub/o/bread/YZWclJhxaA==",
                },
            ],
        };
    }
    return {
        content: [{ type: "text", text: formatResult(result) }],
    };
});
// Tool 2: deep_scan — recursive crawl + check
server.tool("deep_scan", "Recursively crawl a website's internal pages and check all found links for broken URLs. Follows internal links up to the specified depth.", {
    url: z.string().url().describe("The starting URL to crawl"),
    depth: z
        .number()
        .int()
        .min(1)
        .max(3)
        .optional()
        .default(1)
        .describe("Crawl depth 1-3 (free: max 1, Pro: max 3)"),
    format: z
        .enum(["json", "csv"])
        .optional()
        .default("json")
        .describe("Output format: json (default) or csv (Pro only)"),
}, async ({ url, depth, format }) => {
    const result = await deepScan(url, depth);
    if (format === "csv") {
        return {
            content: [
                {
                    type: "text",
                    text: formatCsv(result) +
                        "\n\n---\n💡 CSV export is a Pro feature. Get Pro: https://mbd.pub/o/bread/YZWclJhxaA==",
                },
            ],
        };
    }
    return {
        content: [{ type: "text", text: formatResult(result) }],
    };
});
// Tool 3: check_sitemap — check all URLs from sitemap.xml
server.tool("check_sitemap", "Fetch a sitemap.xml file and check all listed URLs for broken links, redirects, and timeouts. Supports sitemap index files.", {
    url: z.string().url().describe("The sitemap.xml URL to check"),
    format: z
        .enum(["json", "csv"])
        .optional()
        .default("json")
        .describe("Output format: json (default) or csv (Pro only)"),
}, async ({ url, format }) => {
    const result = await checkSitemap(url);
    if (format === "csv") {
        return {
            content: [
                {
                    type: "text",
                    text: formatCsv(result) +
                        "\n\n---\n💡 CSV export is a Pro feature. Get Pro: https://mbd.pub/o/bread/YZWclJhxaA==",
                },
            ],
        };
    }
    return {
        content: [{ type: "text", text: formatResult(result) }],
    };
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
main().catch(console.error);

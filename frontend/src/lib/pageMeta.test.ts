import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allPageMeta, staticPageSeo } from "./pageMeta";

const pages = allPageMeta();

describe("page titles and descriptions", () => {
  it("cover exactly the pages in the sitemap", () => {
    const sitemap = readFileSync("public/sitemap.xml", "utf8");
    const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).sort();
    expect(pages.map((page) => page.path).sort()).toEqual(sitemapPaths);
  });

  it.each(pages.map((page) => [page.path, page.meta] as const))("%s fits in a search result", (_path, meta) => {
    expect(meta.title.length).toBeLessThanOrEqual(60);
    expect(meta.description.length).toBeGreaterThanOrEqual(100);
    expect(meta.description.length).toBeLessThanOrEqual(155);
  });

  it("are unique", () => {
    expect(new Set(pages.map((page) => page.meta.title)).size).toBe(pages.length);
    expect(new Set(pages.map((page) => page.meta.description)).size).toBe(pages.length);
  });

  it("give <Seo> a canonical path and a full preview-image URL", () => {
    expect(staticPageSeo("/about")).toMatchObject({ canonicalPath: "/about", ogImage: undefined });
    expect(staticPageSeo("/solutions/school-management-software").ogImage).toBe(
      "https://www.vedanshsoft.com/og-educationsphere.png"
    );
  });
});

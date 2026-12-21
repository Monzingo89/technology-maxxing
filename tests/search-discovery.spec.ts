import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
const catalog: Array<{ topicId: string; title: string; file: string; poster: string; publishedOn: string }> = JSON.parse(
  readFileSync(new URL("../data/editorial-videos.json", import.meta.url), "utf8"),
);
const canonical = "https://tech.robertjmonzingo.com";

test("the video library is crawlable without JavaScript and links to every lesson", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Browse the video lessons" })).toBeVisible();
  await page.getByRole("link", { name: "Browse the video lessons" }).click();
  await expect(page.getByRole("heading", { name: "Technology in 60 seconds" })).toBeVisible();
  for (const row of catalog)
    await expect(page.locator(`main a[href="/watch/${row.topicId}/"]`)).toContainText(row.title);
  await page.locator('main a[href="/watch/rag/"]').click();
  await expect(page.getByRole("heading", { name: "RAG in 60 seconds" })).toBeVisible();
  await expect(page.getByRole("link", { name: "All video lessons" })).toHaveAttribute("href", "/videos/");
  await context.close();
});

test("sitemaps, canonical video metadata and crawler access match public assets", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  const plain = await robots.text();
  expect(plain).toContain("Allow: /");
  expect(plain).not.toMatch(/Disallow: *\/($|\s)/m);
  expect(plain).toContain(`Sitemap: ${canonical}/video-sitemap.xml`);
  const [index, videoSitemap] = await Promise.all([request.get("/sitemap.xml"), request.get("/video-sitemap.xml")]);
  const videos = await videoSitemap.text();
  expect(videoSitemap.ok()).toBe(true);
  expect(videos.match(/<video:video>/g)?.length).toBe(catalog.length);
  expect(await index.text()).toContain(`<loc>${canonical}/videos/</loc>`);
  for (const row of catalog) {
    const pathname = `/watch/${row.topicId}/`;
    const target = canonical + pathname;
    expect(videos).toContain(`<loc>${target}</loc>`);
    expect(videos).toContain(`<video:content_loc>${target}${row.file}</video:content_loc>`);
    const raw = await request.get(pathname, { headers: { "User-Agent": "OAI-SearchBot/1.4" } });
    expect(raw.ok()).toBe(true);
    expect(raw.headers()["x-robots-tag"] || "").not.toContain("noindex");
    const html = await raw.text();
    expect(html).toContain(`rel="canonical" href="${target}"`);
    const match = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
    expect(match).not.toBeNull();
    expect(JSON.parse(match![1])).toMatchObject({
      "@type":"VideoObject",name:row.title, url:target, contentUrl:target+row.file,
      thumbnailUrl:[target+row.poster],uploadDate:row.publishedOn,duration:"PT59S",
    });
    expect(html).toContain("0:30 · Metaphor");
  }
  const topic = await request.get("/learn/css/");
  expect(await topic.text()).toContain('href="/watch/html/"');
});

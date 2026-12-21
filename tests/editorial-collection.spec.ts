import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
const manifest: Array<{ topicId: string; title: string; file: string; captionsFile: string }> =
  JSON.parse(readFileSync(new URL("../data/editorial-videos.json", import.meta.url), "utf8"));

test.use({ viewport: { width: 390, height: 844 } });

test("curated topics appear once and keep audio unlocked when swiping", async ({ page }) => {
  await page.goto("/#videos");
  const feed = page.getByLabel("Swipeable video feed");
  for (const { title } of manifest) {
    await expect(feed.getByRole("article", { name: `${title}, 59-second explanation`, exact: true })).toHaveCount(1);
  }
  const rag = feed.getByRole("article", { name: "RAG in 60 seconds, 59-second explanation", exact: true });
  const player = page.locator("video.video-shared-player");
  await rag.getByRole("button", { name: "Learn", exact: true }).click();
  await expect.poll(() => player.evaluate((v: HTMLVideoElement) => !v.muted && v.currentTime > 0)).toBe(true);
  const react = feed.getByRole("article", { name: "React in 60 seconds, 59-second explanation" });
  await react.scrollIntoViewIfNeeded();
  await expect.poll(() => player.getAttribute("src")).toContain("/watch/react/");
  await expect.poll(() => player.evaluate((v: HTMLVideoElement) => !v.muted && !v.paused && v.currentTime > 0)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const { topicId, title, file, captionsFile } of manifest) {
  test(`${title}: public page, portrait playback, 59 seconds and captions`, async ({ page, request }) => {
    const route = `/watch/${topicId}/`;
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    const video = page.locator("video");
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => ({
      duration: v.duration, width: v.videoWidth, height: v.videoHeight,
    }))).toEqual({ duration: 59, width: 720, height: 1280 });
    const mp4 = await request.get(route + file, { headers: { Range: "bytes=0-99" } });
    expect([200, 206]).toContain(mp4.status());
    expect(mp4.headers()["content-type"]).toContain("video/mp4");
    const captions = await request.get(route + captionsFile);
    expect(captions.ok()).toBe(true);
    const vtt = await captions.text();
    expect(vtt).toMatch(/^WEBVTT/);
    expect(vtt).toContain("line:50% align:center");
    await page.getByText("Read transcript", { exact: true }).click();
    await expect(page.getByRole("heading", { name: "0:30 · Metaphor" })).toBeVisible();
  });
}

test("HTML and CSS share a lesson with links back to both catalog topics", async ({ page }) => {
  await page.goto("/watch/html/");
  await expect(page.getByRole("link", { name: "Explore this topic" })).toHaveAttribute("href","/learn/html/");
  await expect(page.getByRole("link", { name: "Explore the companion topic" })).toHaveAttribute("href","/learn/css/");
});

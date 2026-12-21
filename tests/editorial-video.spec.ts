import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("the public feed features the narrated RAG lesson on mobile", async ({ page }) => {
  await page.goto("/#videos");
  const slide = page.getByRole("article", { name: "RAG in 60 seconds, 59-second explanation", exact: true });
  const player = page.locator("video.video-shared-player");
  await expect(slide).toBeVisible();
  await slide.getByRole("button", { name: "Learn" }).click();
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) =>
    !video.paused && !video.muted && video.currentTime > 0
  )).toBe(true);
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.duration)).toBeCloseTo(59, 1);
  await expect(slide.getByRole("link", { name: "Open RAG in 60 seconds" })).toHaveAttribute("href", "/watch/rag/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("the standalone watch page plays inline and exposes the transcript", async ({ page }) => {
  await page.goto("/watch/rag/");
  await expect(page.getByRole("heading", { name: "RAG in 60 seconds" })).toBeVisible();
  const player = page.locator("video");
  await expect(player).toHaveAttribute("playsinline", "");
  await expect.poll(() => player.evaluate((video: HTMLVideoElement) => video.duration)).toBeCloseTo(59, 1);
  await page.getByText("Read transcript", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "0:30 · Metaphor" })).toBeVisible();
  await expect(page.getByText(/Imagine asking a librarian/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

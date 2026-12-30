import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';

const SCREENSHOTS_DIR = join('e2e', 'artifacts', 'screenshots');
const VIDEOS_DIR = join('e2e', 'artifacts', 'videos');

/**
 * Captures a PNG screenshot inside `e2e/artifacts/screenshots/`.
 */
export async function saveStoryScreenshot(page: Page, name: string): Promise<void> {
  mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  await page.screenshot({
    fullPage: true,
    path: join(SCREENSHOTS_DIR, `${name}.png`),
  });
}

/**
 * Copies the recorded Playwright video for the current page into `e2e/artifacts/videos/`.
 * Must be called after `page.close()` or `context.close()`.
 */
export async function saveStoryVideo(page: Page, name: string): Promise<void> {
  const video = page.video();
  if (!video) return;
  const sourcePath = await video.path();
  mkdirSync(VIDEOS_DIR, { recursive: true });
  copyFileSync(sourcePath, join(VIDEOS_DIR, `${name}.webm`));
}

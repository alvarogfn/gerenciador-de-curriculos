import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';

const GIFS_DIR = join('e2e', 'artifacts', 'gifs');
const MAX_GIF_SECONDS = '30';
const SCREENSHOTS_DIR = join('e2e', 'artifacts', 'screenshots');
const VIDEOS_DIR = join('e2e', 'artifacts', 'videos');

const FFMPEG_BINARY_NAMES = ['ffmpeg-linux', 'ffmpeg-mac', 'ffmpeg.exe', 'ffmpeg'];

function findFfmpegInDir(baseDir: string): null | string {
  if (!existsSync(baseDir)) return null;
  const entries = readdirSync(baseDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('ffmpeg-')) continue;
    for (const binary of FFMPEG_BINARY_NAMES) {
      const candidate = join(baseDir, entry.name, binary);
      if (existsSync(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function supportsGifMuxer(binary: string): boolean {
  try {
    const out = execFileSync(binary, ['-hide_banner', '-muxers'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return /^\s*\.?E\S*\s+gif\b/m.test(out);
  } catch {
    return false;
  }
}

/**
 * Resolves an `ffmpeg` executable capable of encoding optimized GIFs.
 * Prefers `PLAYWRIGHT_FFMPEG_PATH`, then Playwright's bundled `ffmpeg` (if built with
 * GIF muxer support), falling back to full `ffmpeg` on `PATH`.
 */
export function resolvePlaywrightFfmpeg(): null | string {
  const candidates: string[] = [];

  const override = process.env.PLAYWRIGHT_FFMPEG_PATH;
  if (override && existsSync(override)) {
    candidates.push(override);
  }

  const browserDirs = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    '/opt/ms-playwright',
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter((dir): dir is string => Boolean(dir));

  for (const dir of browserDirs) {
    const found = findFfmpegInDir(dir);
    if (found) candidates.push(found);
  }

  candidates.push('ffmpeg');

  for (const candidate of candidates) {
    if (supportsGifMuxer(candidate)) {
      return candidate;
    }
  }

  return null;
}

/**
 * Converts a `.webm` video into an optimized palette-mapped GIF capped at 30 seconds.
 * Returns `null` if no `ffmpeg` binary with GIF muxer support is available.
 */
export function convertWebmToGif(webmPath: string, gifPath: string): null | string {
  const ffmpeg = resolvePlaywrightFfmpeg();
  if (!ffmpeg) {
    return null;
  }

  const filter =
    'fps=8,scale=720:-1:flags=lanczos,split[s0][s1];' +
    '[s0]palettegen=max_colors=128:stats_mode=diff[p];' +
    '[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle';

  execFileSync(
    ffmpeg,
    ['-y', '-i', webmPath, '-t', MAX_GIF_SECONDS, '-vf', filter, '-loop', '0', gifPath],
    {
      stdio: 'pipe',
    },
  );

  return gifPath;
}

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
 * Copies the recorded Playwright video into `e2e/artifacts/videos/` and converts it
 * to an optimized GIF (<= 30s) in `e2e/artifacts/gifs/`.
 * Must be called after `page.close()` or `context.close()`.
 */
export async function saveStoryVideo(page: Page, name: string): Promise<null | string> {
  const video = page.video();
  if (!video) return null;

  const sourcePath = await video.path();
  mkdirSync(VIDEOS_DIR, { recursive: true });
  const webmPath = join(VIDEOS_DIR, `${name}.webm`);
  copyFileSync(sourcePath, webmPath);

  mkdirSync(GIFS_DIR, { recursive: true });
  const gifPath = join(GIFS_DIR, `${name}.gif`);
  return convertWebmToGif(webmPath, gifPath);
}

/**
 * Closes the browser context and persists both the `.webm` video and optimized `.gif`
 * even when called from a `finally` block after a test failure.
 */
export async function finalizeStoryArtifacts(
  context: BrowserContext,
  page: Page,
  name: string,
): Promise<void> {
  await context.close();
  await saveStoryVideo(page, name);
}

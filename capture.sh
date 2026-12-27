#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project.}"
if [[ "$CAPTURE_DIR" != /* ]]; then
  echo "CAPTURE_DIR must be an absolute path." >&2
  exit 1
fi
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo "Capture evidence must be outside the project directory." >&2; exit 1 ;;
esac
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p env CAPTURE_URL="$CAPTURE_URL" CAPTURE_DIR="$CAPTURE_DIR" node - <<'NODE'
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');

const runtime = path.join(os.homedir(), '.local/share/omgithub-playwright');
const runtimeRequire = createRequire(path.join(runtime, 'package.json'));
let chromium;
let launchOptions;
try {
  ({ chromium } = runtimeRequire('playwright'));
  const configPath = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  launchOptions = { ...config.browser.launchOptions, timeout: 30000 };
  if (process.platform === 'linux' && !process.env.DISPLAY) {
    process.env.DISPLAY = ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim();
  }
} catch (error) {
  console.error(`Browser setup unavailable: ${error.message}`);
  process.exit(75);
}

const url = process.env.CAPTURE_URL;
const output = process.env.CAPTURE_DIR;
try {
  new URL(url);
} catch {
  console.error('CAPTURE_URL must be a valid absolute URL.');
  process.exit(1);
}
fs.mkdirSync(output, { recursive: true });
const origin = new URL(url).origin;
let browser;
let failureCode = 1;
const infrastructureFailure = error => {
  failureCode = 75;
  throw error;
};

(async () => {
  try {
    browser = await chromium.launch(launchOptions).catch(infrastructureFailure);
    for (const [name, viewport, mobile] of [
      ['desktop', { width: 1440, height: 900 }, false],
      ['mobile', { width: 390, height: 844 }, true]
    ]) {
      const context = await browser.newContext({
        viewport,
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: mobile ? 2 : 1,
        ignoreHTTPSErrors: false
      }).catch(infrastructureFailure);
      const page = await context.newPage().catch(infrastructureFailure);
      await context.setExtraHTTPHeaders({ 'Cache-Control': 'no-cache' }).catch(infrastructureFailure);
      page.setDefaultTimeout(30000);
      const defects = [];
      page.on('pageerror', error => defects.push(`JavaScript error: ${error.message}`));
      page.on('response', response => {
        if (response.status() >= 400 && new URL(response.url()).origin === origin) {
          if ([408, 429, 500, 502, 503, 504].includes(response.status())) failureCode = 75;
          defects.push(`HTTP ${response.status()}: ${response.url()}`);
        }
      });

      let response;
      try {
        const targetUrl = new URL(url);
        targetUrl.searchParams.set('_capture', '52113863656');
        response = await page.goto(targetUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 45000 });
      } catch (error) {
        infrastructureFailure(error);
      }
      if (!response || !response.ok()) {
        const status = response?.status();
        if (!status || [408, 429, 500, 502, 503, 504].includes(status)) failureCode = 75;
        throw new Error(`Preview navigation failed${status ? ` (HTTP ${status})` : ''}.`);
      }

      try {
        await page.waitForFunction(() => {
          const canvas = document.querySelector('#game');
          const play = document.querySelector('#play-button');
          const title = document.querySelector('#title-screen.visible');
          return canvas && canvas.width > 0 && canvas.height > 0 && play && title &&
            play.getBoundingClientRect().width > 0 && play.getBoundingClientRect().height > 0;
        }, { timeout: 30000 });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      } catch (error) {
        throw new Error(`Game did not render correctly in ${name} view: ${error.message}`);
      }
      if (defects.length) throw new Error(defects.join('\n'));
      await page.screenshot({ path: path.join(output, `final-${name}.png`), timeout: 30000 }).catch(error => {
        if (error.name === 'TimeoutError' || !browser.isConnected()) failureCode = 75;
        throw error;
      });
      await context.close().catch(error => { failureCode = 75; throw error; });
      console.log(`Saved ${path.join(output, `final-${name}.png`)}`);
    }
  } catch (error) {
    console.error(error);
    process.exitCode = failureCode;
  } finally {
    if (browser) {
      try { await browser.close(); }
      catch (error) {
        console.error(`Could not close capture browser: ${error.message}`);
        process.exitCode ||= 75;
      }
    }
  }
})();
NODE

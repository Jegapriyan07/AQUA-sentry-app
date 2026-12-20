import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import puppeteer from 'puppeteer-core';

const url = process.env.AQUASENTRY_TEST_URL || 'http://127.0.0.1:5173/';
const chrome = await launch({
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
});

try {
  const result = await lighthouse(url, {
    port: chrome.port,
    logLevel: 'error',
    onlyCategories: ['accessibility'],
    formFactor: 'mobile',
    screenEmulation: {
      mobile: true,
      width: 360,
      height: 800,
      deviceScaleFactor: 1,
      disabled: false,
    },
  });
  if (!result) throw new Error('Lighthouse did not return an audit result.');

  const score = Math.round((result.lhr.categories.accessibility.score ?? 0) * 100);
  console.log(`Lighthouse accessibility score at 360px: ${score}`);
  const failedAudits = Object.values(result.lhr.audits)
    .filter((audit) => audit.score !== null && audit.score < 1 && audit.details?.type !== 'opportunity')
    .map((audit) => {
      const affected = audit.details?.items
        ?.map((item) => {
          const node = item.node;
          if (!node) return '';
          return [node.selector || node.path, node.snippet].filter(Boolean).join(': ');
        })
        .filter(Boolean);
      return `- ${audit.id}: ${audit.title}${affected?.length ? ` (${affected.join(', ')})` : ''}`;
    });
  if (failedAudits.length > 0) console.log(failedAudits.join('\n'));

  if (score < 90) {
    throw new Error(`Lighthouse accessibility score ${score} is below the required 90.`);
  }

  const browser = await puppeteer.connect({
    browserURL: `http://127.0.0.1:${chrome.port}`,
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1 });
    const origin = new URL(url).origin;
    for (const route of ['/', '/report', '/officer']) {
      await page.goto(new URL(route, origin).href, { waitUntil: 'domcontentloaded' });
      await new Promise((resolve) => setTimeout(resolve, 300));
      const sizes = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }));
      if (sizes.document > sizes.viewport || sizes.body > sizes.viewport) {
        throw new Error(`Horizontal overflow at 360px on ${route}: ${JSON.stringify(sizes)}`);
      }
    }
    console.log('360px layout check passed for home, report, and officer screens.');
  } finally {
    await browser.disconnect();
  }
} finally {
  await chrome.kill();
}

import express from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';

const app = express();
app.use(cors());
app.use(express.json());

// ── Helper: launch browser ────────────────────────────────────────────────────
async function launchBrowser() {
  return puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled', // hide bot detection
      '--disable-infobars',
      '--window-size=1366,768',
    ],
  });
}

// ── Helper: extract steps from text ──────────────────────────────────────────
function extractSteps(text) {
  return text.split('\n')
    .map(l => l.trim())
    .filter(l => /^\d+[.)]\s+.{10,}/.test(l))
    .map(l => l.replace(/^\d+[.)]\s+/, '').trim());
}

function extractBullets(text) {
  return text.split('\n')
    .map(l => l.trim())
    .filter(l => /^[-*>•►]\s+.{5,}/.test(l))
    .map(l => l.replace(/^[-*>•►]\s+/, '').trim());
}

// ── Helper: scrape a single page ──────────────────────────────────────────────
async function scrapePage(browser, url) {
  const page = await browser.newPage();

  // Look like a real browser
  await page.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  );
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Referer': 'https://www.google.com/',
  });

  // Override navigator.webdriver to hide Puppeteer
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  // ⚡ KEY FIX: use domcontentloaded instead of networkidle2
  // domcontentloaded fires as soon as HTML is parsed — much faster
  // networkidle2 waits for ALL network requests to finish — slow + times out
  await page.goto(url, {
    waitUntil: 'domcontentloaded',
    timeout: 15000, // 15s instead of 30s
  });

  // Small wait for any JS to render content
  await new Promise(r => setTimeout(r, 1500));

  const scraped = await page.evaluate(() => {
    ['script','style','nav','footer','header','aside','.menu','.sidebar']
      .forEach(sel => document.querySelectorAll(sel).forEach(el => el.remove()));

    const main =
      document.querySelector('.entry-content') ||
      document.querySelector('.post-content') ||
      document.querySelector('main') ||
      document.querySelector('article') ||
      document.querySelector('.content') ||
      document.body;

    const rawText = main ? main.innerText : '';

    const headings = [...document.querySelectorAll('h1,h2,h3,h4')]
      .map(h => ({ level: h.tagName.toLowerCase(), text: h.innerText.trim() }))
      .filter(h => h.text.length > 2);

    const listSteps = [...document.querySelectorAll('ol li')]
      .map(li => li.innerText.trim()).filter(t => t.length > 5);

    const listBullets = [...document.querySelectorAll('ul li')]
      .map(li => li.innerText.trim()).filter(t => t.length > 5);

    const tables = [...document.querySelectorAll('table')].map(table => {
      const rows = [...table.querySelectorAll('tr')].map(tr =>
        [...tr.querySelectorAll('th,td')].map(cell => cell.innerText.trim())
      );
      return rows.filter(r => r.some(c => c.length > 0));
    });

    const links = [...document.querySelectorAll('a[href]')]
      .map(a => ({ text: a.innerText.trim(), href: a.href }))
      .filter(l => l.href.includes('dlsu') && l.text.length > 2)
      .slice(0, 30);

    return { rawText, headings, listSteps, listBullets, tables, links };
  });

  await page.close();
  return scraped;
}

// ── ROUTE: /scrape (original) ─────────────────────────────────────────────────
app.post('/scrape', async (req, res) => {
  const { url, options } = req.body;
  if (!url || !url.startsWith('http'))
    return res.status(400).json({ success: false, error: 'Invalid URL' });

  let browser;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36'
    );
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await new Promise(r => setTimeout(r, 1000));

    const result = {};

    if (options.headings) {
      result.headings = await page.evaluate(() =>
        [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
          .map(el => ({ level: el.tagName.toLowerCase(), text: el.innerText.trim() }))
          .filter(h => h.text)
      );
    }
    if (options.links) {
      result.links = await page.evaluate(() =>
        [...new Set([...document.querySelectorAll('a[href]')]
          .map(a => a.href).filter(h => h.startsWith('http'))
        )].slice(0, 200)
      );
    }
    if (options.images) {
      result.images = await page.evaluate(() =>
        [...document.querySelectorAll('img[src]')]
          .map(img => ({ src: img.src, alt: img.alt || '' }))
          .filter(i => i.src.startsWith('http')).slice(0, 100)
      );
    }
    if (options.tables) {
      result.tables = await page.evaluate(() =>
        [...document.querySelectorAll('table')].map(table => {
          const rows = [...table.querySelectorAll('tr')].map(tr =>
            [...tr.querySelectorAll('th,td')].map(cell => cell.innerText.trim())
          );
          return rows.filter(r => r.length > 0);
        })
      );
    }

    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (browser) await browser.close();
  }
});

// ── ROUTE: /scrape-concern ────────────────────────────────────────────────────
app.post('/scrape-concern', async (req, res) => {
  const { url, concern } = req.body;
  if (!url || !url.startsWith('http'))
    return res.status(400).json({ success: false, error: 'Invalid URL' });

  let browser;
  try {
    browser = await launchBrowser();
    const scraped = await scrapePage(browser, url);

    const allSteps = [...new Set([...scraped.listSteps, ...extractSteps(scraped.rawText)])];
    const allBullets = [...new Set([...scraped.listBullets, ...extractBullets(scraped.rawText)])];

    res.json({
      success: true,
      concern: concern || 'Unknown',
      url,
      data: {
        headings: scraped.headings,
        steps: allSteps,
        bullets: allBullets,
        tables: scraped.tables,
        links: scraped.links,
        rawText: scraped.rawText.slice(0, 8000),
        summary: scraped.rawText.split('\n').find(l => l.trim().length > 40) || '',
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (browser) await browser.close();
  }
});

// ── ROUTE: /scrape-bulk ───────────────────────────────────────────────────────
app.post('/scrape-bulk', async (req, res) => {
  const { pages } = req.body;
  if (!pages || !Array.isArray(pages) || pages.length === 0)
    return res.status(400).json({ success: false, error: 'No pages provided' });

  const results = [];
  let browser;

  try {
    browser = await launchBrowser();

    for (const { concern, url } of pages) {
      if (!url || !url.startsWith('http')) {
        results.push({ concern, url, success: false, error: 'Invalid URL' });
        continue;
      }
      try {
        console.log(`[bulk] ${concern} — ${url}`);
        const scraped = await scrapePage(browser, url);
        results.push({
          concern, url, success: true,
          steps: [...new Set([...scraped.listSteps, ...extractSteps(scraped.rawText)])],
          bullets: [...new Set([...scraped.listBullets, ...extractBullets(scraped.rawText)])],
          rawText: scraped.rawText.slice(0, 8000),
        });
        await new Promise(r => setTimeout(r, 1000)); // small delay between pages
      } catch (err) {
        results.push({ concern, url, success: false, error: err.message });
      }
    }

    res.json({
      success: true,
      total: results.length,
      scraped: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (browser) await browser.close();
  }
});

app.listen(3001, () => {
  console.log('🕷️  Scraper running on http://localhost:3001');
  console.log('   POST /scrape          — headings, links, images, tables');
  console.log('   POST /scrape-concern  — structured concern data (steps, bullets)');
  console.log('   POST /scrape-bulk     — multiple pages at once');
});

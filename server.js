import express from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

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
      '--start-maximized',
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
    timeout: 1800000, // 60s
  });

  // Small wait for any JS to render content
  await new Promise(r => setTimeout(r, 3000));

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
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 1800000 });
    await new Promise(r => setTimeout(r, 2000));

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
        if (options.text) {
      result.text = await page.evaluate(() => {
        ['script','style','nav','footer','header','aside'].forEach(s =>
          document.querySelectorAll(s).forEach(el => el.remove())
        );
        const main =
          document.querySelector('.entry-content') ||
          document.querySelector('main') ||
          document.querySelector('article') ||
          document.body;
        if (!main) return '';
        const raw = main.innerText || '';
        return raw.split('\n').map(l => l.trim()).filter(l => l.length > 0).join('\n');
      });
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
        await new Promise(r => setTimeout(r, 2000)); // small delay between pages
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

// app.listen moved to end of file


// ── CRAWL STATE HELPERS ──────────────────────────────────────────────────────
const SAVE_DIR = './crawl-saves';
if (!fs.existsSync(SAVE_DIR)) fs.mkdirSync(SAVE_DIR);

function saveStateKey(domain) {
  return path.join(SAVE_DIR, domain.replace(/[^a-z0-9]/gi, '_') + '.json');
}

function loadState(domain) {
  const file = saveStateKey(domain);
  if (fs.existsSync(file)) {
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      console.log(`[crawl] Resuming: ${raw.visited.length} visited, ${raw.queue.length} queued, ${raw.results.length} results`);
      return { visited: new Set(raw.visited), queue: raw.queue, results: raw.results };
    } catch { return null; }
  }
  return null;
}

function saveState(domain, visited, queue, results) {
  fs.writeFileSync(saveStateKey(domain), JSON.stringify({
    savedAt: new Date().toISOString(), domain,
    visited: [...visited], queue, results,
  }, null, 2));
}

function clearState(domain) {
  const file = saveStateKey(domain);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}

// ── ROUTE: /crawl-state ───────────────────────────────────────────────────────
app.get('/crawl-state', (req, res) => {
  const { domain } = req.query;
  if (!domain) return res.json({ hasSave: false });
  const file = saveStateKey(domain);
  if (!fs.existsSync(file)) return res.json({ hasSave: false });
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    res.json({ hasSave: true, savedAt: raw.savedAt, domain: raw.domain, visited: raw.visited.length, queue: raw.queue.length, results: raw.results.length });
  } catch { res.json({ hasSave: false }); }
});

// ── ROUTE: /crawl-clear ───────────────────────────────────────────────────────
app.post('/crawl-clear', (req, res) => {
  const { domain } = req.body;
  if (!domain) return res.status(400).json({ success: false });
  clearState(domain);
  res.json({ success: true });
});

// ── ROUTE: /crawl (SSE streaming) ────────────────────────────────────────────
// Streams results live via Server-Sent Events as each tab finishes.
// Client receives: { type: 'page'|'done'|'error', data: ... }
app.get('/crawl', async (req, res) => {
  const {
    url,
    maxPages    = 10,
    concurrency = 3,
    resume      = 'true',
  } = req.query;

  if (!url || !url.startsWith('http')) {
    res.status(400).end('Invalid URL'); return;
  }

  // ── SSE setup ──
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (type, data) => {
    res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  };

  const startDomain = new URL(url).hostname;
  const normalize   = (u) => u.split('#')[0].replace(/\/$/, '');
  const maxP        = parseInt(maxPages);
  const conc        = parseInt(concurrency);

  let visited  = new Set();
  let queue    = [url];
  let results  = [];

  if (resume === 'true') {
    const saved = loadState(startDomain);
    if (saved) { visited = saved.visited; queue = saved.queue; results = saved.results; }
  }

  const inProgress = new Set();

  send('status', { message: `Starting crawl of ${startDomain}`, visited: visited.size, queue: queue.length, done: results.length, max: maxP });

  async function scrapeTab(browser, rawUrl) {
    const normalized = normalize(rawUrl);
    const page = await browser.newPage();

    await page.setRequestInterception(true);
    page.on('request', req => {
      ['image','stylesheet','font','media'].includes(req.resourceType()) ? req.abort() : req.continue();
    });

    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36');
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
    });

    let pageData = { url: normalized, status: 'ok' };

    try {
      await page.goto(normalized, { waitUntil: 'domcontentloaded', timeout: 1800000 });
      await new Promise(r => setTimeout(r, 300));

      const foundLinks = await page.evaluate((domain) => {
        return [...document.querySelectorAll('a[href]')]
          .map(a => { try { return new URL(a.href).href; } catch { return null; } })
          .filter(href => {
            if (!href) return false;
            try {
              const u = new URL(href);
              return u.hostname === domain && (u.protocol === 'http:' || u.protocol === 'https:') &&
                !href.match(/\.(pdf|jpg|jpeg|png|gif|svg|zip|doc|docx|xls|xlsx|mp4|mp3)$/i);
            } catch { return false; }
          });
      }, startDomain);

      for (const link of foundLinks) {
        const norm = normalize(link);
        if (!visited.has(norm) && !inProgress.has(norm) && !queue.map(normalize).includes(norm)) {
          queue.push(link);
        }
      }

      const scraped = await page.evaluate(() => {
        ['script','style','nav','footer','header','aside'].forEach(s =>
          document.querySelectorAll(s).forEach(el => el.remove())
        );
        const main = document.querySelector('.entry-content') || document.querySelector('main') ||
          document.querySelector('article') || document.body;
        const rawText = main ? main.innerText : '';
        const text = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0).join('\n');
        const headings = [...document.querySelectorAll('h1,h2,h3,h4')]
          .map(h => ({ level: h.tagName.toLowerCase(), text: h.innerText.trim() }))
          .filter(h => h.text.length > 1);
        const tables = [...document.querySelectorAll('table')].map(table => {
          const rows = [...table.querySelectorAll('tr')].map(tr =>
            [...tr.querySelectorAll('th,td')].map(cell => cell.innerText.trim())
          );
          return rows.filter(r => r.some(c => c.length > 0));
        });
        return { text, headings, tables };
      });

      pageData = { ...pageData, headings: scraped.headings, text: scraped.text.slice(0, 10000), tables: scraped.tables, linkCount: foundLinks.length };
    } catch (err) {
      pageData.status = 'failed'; pageData.error = err.message;
    }

    await page.close();
    return pageData;
  }

  let browser;
  try {
    browser = await launchBrowser();

    while ((queue.length > 0 || inProgress.size > 0) && results.length < maxP) {
      const batch = [];
      while (queue.length > 0 && batch.length + inProgress.size < conc && results.length + inProgress.size + batch.length < maxP) {
        const raw  = queue.shift();
        const norm = normalize(raw);
        if (visited.has(norm) || inProgress.has(norm)) continue;
        visited.add(norm);
        inProgress.add(norm);
        batch.push({ raw, norm });
        send('status', { message: `Opening tab: ${norm.replace(/https?:\/\/[^\/]+/, '')}`, visited: visited.size, queue: queue.length, done: results.length, max: maxP });
      }

      if (batch.length === 0) break;

      const batchResults = await Promise.all(
        batch.map(({ raw, norm }) =>
          scrapeTab(browser, raw).then(data => {
            inProgress.delete(norm);
            results.push(data);
            saveState(startDomain, visited, queue, results);
            // Stream each page result live
            send('page', { ...data, done: results.length, max: maxP, queue: queue.length });
            return data;
          })
        )
      );
    }

    if (results.length >= maxP || queue.length === 0) clearState(startDomain);

    send('done', { pagesScraped: results.filter(r => r.status === 'ok').length, pagesFailed: results.filter(r => r.status === 'failed').length, totalVisited: visited.size, queueRemaining: queue.length, domain: startDomain, concurrency: conc });
    res.end();

  } catch (err) {
    saveState(startDomain, visited, queue, results);
    send('error', { message: err.message });
    res.end();
  } finally {
    if (browser) await browser.close();
  }
});

// Keep POST /crawl for backward compat (just redirects logic)
app.post('/crawl', (req, res) => {
  res.status(400).json({ error: 'Use GET /crawl with SSE. See crawler UI.' });
});


app.listen(3001, () => {
  console.log('🕷️  Scraper running on http://localhost:3001');
  console.log('   POST /scrape          — headings, links, images, tables');
  console.log('   POST /scrape-concern  — structured concern data (steps, bullets)');
  console.log('   POST /scrape-bulk     — multiple pages at once');
  console.log('   POST /crawl           — crawl all same-domain links, no revisits');
});
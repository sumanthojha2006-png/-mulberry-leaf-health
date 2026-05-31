import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('[CONSOLE]', msg.text()));
  page.on('pageerror', e => console.log('PAGE_ERROR:', e.message));

  try {
    await page.goto('http://localhost:4173', { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 4000));
    
    const len = await page.evaluate(() => document.getElementById('root')?.innerHTML.length || 0);
    console.log(`[Preview] HTML Length:`, len);
  } catch (err) {
    console.error(`Script Error:`, err.message);
  }
  await browser.close();
})();

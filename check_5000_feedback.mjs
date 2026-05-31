import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('[CONSOLE]', msg.type(), msg.text()));
  page.on('pageerror', e => console.log('PAGE_ERROR:', e.message));

  try {
    await page.goto('http://localhost:5000/feedback', { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 4000));
    const len = await page.evaluate(() => document.body.innerHTML.length);
    console.log('Body HTML Length:', len);
    const rootHtml = await page.evaluate(() => document.getElementById('root')?.innerHTML.length);
    console.log('Root HTML Length:', rootHtml);
  } catch (err) {
    console.error('Script Error:', err);
  }

  await browser.close();
})();

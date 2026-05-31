import puppeteer from 'puppeteer';
import fs from 'fs';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('pageerror', e => console.log('PAGE_ERROR:', e.message));
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('CONSOLE_ERROR:', msg.text());
  });

  try {
    await page.goto('http://localhost:5173/feedback', { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 8000));
    
    const rootHtml = await page.evaluate(() => {
      const root = document.getElementById('root');
      return root ? root.innerHTML.length : -1;
    });
    console.log('Feedback Route Root HTML length:', rootHtml);
  } catch (err) {
    console.error('Script Error:', err);
  }

  await browser.close();
})();

import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log(`[CONSOLE] ${msg.text()}`));
  page.on('pageerror', error => console.error('[PAGEERROR]', error.message));

  console.log('Navigating...');
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded' });
    console.log('Waiting 15s for Vite to compile & React to mount...');
    await new Promise(r => setTimeout(r, 15000));
    
    const rootHtml = await page.evaluate(() => {
      const root = document.getElementById('root');
      return root ? root.innerHTML : 'ROOT_NOT_FOUND';
    });
    console.log('ROOT HTML LENGTH:', rootHtml.length);
    console.log('ROOT HTML PREVIEW:', rootHtml.substring(0, 500));
  } catch (err) {
    console.error('Script Error:', err);
  }

  await browser.close();
  console.log('Done.');
})();

import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('pageerror', error => console.error('BROWSER ERROR:', error.message));
  page.on('response', response => {
    if (!response.ok()) {
      console.log(`[404_DETECTED] ${response.url()} - ${response.status()}`);
    }
  });

  console.log('Navigating...');
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded', timeout: 5000 });
    await new Promise(r => setTimeout(r, 1000));
  } catch (err) {
  }

  await browser.close();
  console.log('Done.');
})();

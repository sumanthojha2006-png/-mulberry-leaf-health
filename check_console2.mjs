import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    console.log(`[CONSOLE_${msg.type().toUpperCase()}] ${msg.text()}`);
  });
  page.on('pageerror', error => {
    console.log(`[PAGEERROR] ${error.message}`);
  });

  console.log('Navigating...');
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded', timeout: 5000 });
    await new Promise(r => setTimeout(r, 2000));
  } catch (err) {}

  await browser.close();
  console.log('Done.');
})();

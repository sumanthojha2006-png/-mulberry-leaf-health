import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  console.log('Navigating...');
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle2', timeout: 5000 });
  } catch (err) {}

  const html = await page.evaluate(() => document.body.outerHTML);
  console.log('BODY HTML:', html);
  await browser.close();
  console.log('Done.');
})();

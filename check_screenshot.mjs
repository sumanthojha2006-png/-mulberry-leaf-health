import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  await page.setViewport({ width: 1280, height: 800 });

  try {
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 15000));
    await page.screenshot({ path: 'screenshot.png' });
    console.log('Saved screenshot.png');
  } catch (err) {
    console.error('Script Error:', err);
  }

  await browser.close();
})();

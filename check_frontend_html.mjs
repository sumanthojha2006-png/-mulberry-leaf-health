import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', error => console.error('BROWSER ERROR:', error.message));
  page.on('requestfailed', request =>
    console.error(`REQUEST FAILED: ${request.url()} - ${request.failure()?.errorText}`)
  );
  page.on('response', response => {
    if (!response.ok()) {
      console.error(`BAD RESPONSE: ${response.url()} - ${response.status()}`);
    }
  });

  console.log('Navigating to http://localhost:5173...');
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded', timeout: 10000 });
    
    // Wait a little bit for React to try and mount
    await new Promise(r => setTimeout(r, 2000));
    
    const html = await page.evaluate(() => document.body.innerHTML);
    console.log('BODY HTML:', html);
  } catch (err) {
    console.error('Failed to load page:', err);
  }

  await browser.close();
})();

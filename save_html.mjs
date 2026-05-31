import puppeteer from 'puppeteer';
import fs from 'fs';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  try {
    await page.goto('http://localhost:5173', { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 8000));
    
    const rootHtml = await page.evaluate(() => {
      const root = document.getElementById('root');
      return root ? root.innerHTML : 'ROOT_NOT_FOUND';
    });
    fs.writeFileSync('root_html_output.txt', rootHtml);
    console.log('Saved root HTML to root_html_output.txt');
  } catch (err) {
    console.error('Script Error:', err);
  }

  await browser.close();
})();

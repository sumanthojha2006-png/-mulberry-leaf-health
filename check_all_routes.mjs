import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  
  const testRoute = async (url) => {
    const page = await browser.newPage();
    let hasError = false;
    page.on('pageerror', e => { hasError = true; console.log(`[${url}] PAGE_ERROR:`, e.message); });
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('favicon') && !text.includes('404')) {
          console.log(`[${url}] CONSOLE_ERROR:`, text);
        }
      }
    });

    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await new Promise(r => setTimeout(r, 6000));
      const len = await page.evaluate(() => document.getElementById('root')?.innerHTML.length || 0);
      console.log(`[${url}] HTML Length:`, len);
    } catch (err) {
      console.error(`[${url}] Script Error:`, err.message);
    }
    await page.close();
  };

  await testRoute('http://localhost:5173/');
  await testRoute('http://localhost:5173/feedback');
  await testRoute('http://localhost:5173/#farmer-dashboard');
  
  // Set localStorage via a page, then reload
  const p = await browser.newPage();
  await p.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => {
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userRole', 'farmer');
  });
  await p.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 6000));
  const l2 = await p.evaluate(() => document.getElementById('root')?.innerHTML.length || 0);
  console.log(`[Farmer Dashboard] HTML Length:`, l2);
  
  await p.evaluate(() => {
    localStorage.setItem('userRole', 'buyer');
  });
  await p.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 6000));
  const l3 = await p.evaluate(() => document.getElementById('root')?.innerHTML.length || 0);
  console.log(`[Buyer Dashboard] HTML Length:`, l3);

  await browser.close();
})();

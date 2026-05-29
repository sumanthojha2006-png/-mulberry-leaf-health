const puppeteer = require("puppeteer");

async function scrapeCocoonPrices() {
  try {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();

    await page.goto(
      "https://www.kisandeals.com/mandiprices/SILK-COCOON(BH)-DOUBLE-HYBR/ALL/ALL",
      { waitUntil: "domcontentloaded" }
    );

    await page.evaluate(() => window.scrollBy(0, 1000));
    await new Promise(resolve => setTimeout(resolve, 10000));

    const data = await page.evaluate(() => {
      const results = [];

      const dailyTable = document.querySelector("div.container h2 + table");
      if (dailyTable) {
        const rows = dailyTable.querySelectorAll("tbody tr");
        rows.forEach(row => {
          const cells = row.querySelectorAll("td");
          if (cells.length >= 3) {
            results.push({
              source: "daily",
              date: cells[0]?.innerText.trim(),
              kgPrice: cells[1]?.innerText.trim(),
              quintalPrice: cells[2]?.innerText.trim(),
              breed: "Silk Cocoon(bh) Double Hybr",
              market: "India"
            });
          }
        });
      }

      const summaryTable = document.querySelector("#market-summary-tables table");
      if (summaryTable) {
        const rows = summaryTable.querySelectorAll("tbody tr");
        rows.forEach(row => {
          const cells = row.querySelectorAll("td");
          if (cells.length === 2 && cells[1].innerText.includes("₹")) {
            results.push({
              source: "summary",
              label: cells[0]?.innerText.trim(),
              price: cells[1]?.innerText.trim()
            });
          }
        });
      }

      return results;
    });

    await browser.close();
    return data;
  } catch (error) {
    console.error("Scraper failed:", error);
    return [];
  }
}

scrapeCocoonPrices().then(data => {
  console.log("Scraped data:", JSON.stringify(data, null, 2));
});

module.exports = scrapeCocoonPrices;





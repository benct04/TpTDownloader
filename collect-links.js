const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
    const MAX_CLICKS = 5000;
    const OUTPUT_FILE = 'download-items.json';

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext({ storageState: 'tpt-session.json' });
    const page = await context.newPage();

    // Map key: bundleUrl (for bundles) or itemUrl (for singles)
    const entries = new Map();

    if (fs.existsSync(OUTPUT_FILE)) {
        const saved = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
        for (const entry of saved) {
            const key = entry.bundleUrl || entry.items[0];
            entries.set(key, {
                bundleUrl: entry.bundleUrl,
                items: new Set(entry.items)
            });
        }
    }
    console.log(`Loaded ${entries.size} existing purchases.`);

    await page.goto(
        'https://www.teacherspayteachers.com/My-Purchases',
        { waitUntil: 'domcontentloaded', timeout: 60000 }
    );

    console.log('\nWait for the page to load, then press ENTER in this terminal...');
    await new Promise(resolve => process.stdin.once('data', resolve));

    const saveProgress = () => {
        const data = [...entries.values()].map(e => ({
            bundleUrl: e.bundleUrl,
            items: [...e.items]
        }));
        fs.writeFileSync(OUTPUT_FILE, JSON.stringify(data, null, 2));
    };

    let clickCount = 1;

    try {
        while (true) {
            console.log(`\n===== STEP ${clickCount} =====`);

            // Group download links by their purchase card container
            const groups = await page.evaluate(() => {
                const links = Array.from(document.querySelectorAll('a[href^="/Download/"]'));
                const cardMap = new Map();

                for (const link of links) {
                    // Find the purchase card wrapper (avoids matching inner <li> items)
                    let card = link.closest(
                        '[class*="PurchaseCard"], [class*="MyPurchasesItem"], [data-testid*="purchase"], article'
                    );
                    if (!card) {
                        // Fallback: walk up to a common row container
                        card = link.parentElement?.parentElement?.parentElement?.parentElement || document.body;
                    }
                    if (!cardMap.has(card)) cardMap.set(card, []);
                    if (!cardMap.get(card).includes(link.href)) {
                        cardMap.get(card).push(link.href);
                    }
                }
                return Array.from(cardMap.values());
            });

            let newLinksFound = 0;

            for (const group of groups) {
                if (group.length === 1) {
                    // Standalone item (or a bundle whose main download button is grayed out)
                    const url = group[0];
                    if (!entries.has(url)) {
                        entries.set(url, { bundleUrl: null, items: new Set([url]) });
                        newLinksFound++;
                    }
                } else if (group.length > 1) {
                    // Bundle: first link is the bundle, the rest are its included items
                    const [bundleUrl, ...childItems] = group;
                    if (!entries.has(bundleUrl)) {
                        entries.set(bundleUrl, { bundleUrl, items: new Set() });
                        newLinksFound++;
                    }
                    const entry = entries.get(bundleUrl);
                    for (const item of childItems) {
                        if (!entry.items.has(item)) {
                            entry.items.add(item);
                            newLinksFound++;
                        }
                    }
                }
            }

            console.log(`Found ${groups.length} cards (${newLinksFound} new links) | Total purchases: ${entries.size}`);

            if (newLinksFound > 0) saveProgress();

            const nextButtons = page.locator('a[aria-label="Go to next page"]');
            const buttonCount = await nextButtons.count();

            let nextButton = null;
            for (let i = 0; i < buttonCount; i++) {
                const button = nextButtons.nth(i);
                const disabled = await button.getAttribute('aria-disabled');
                if (disabled !== 'true') {
                    nextButton = button;
                    break;
                }
            }

            if (!nextButton) {
                console.log('No enabled next button found. Reached the end!');
                break;
            }

            await nextButton.click();
            await page.waitForTimeout(newLinksFound > 0 ? 3000 : 1200);

            clickCount++;
            if (clickCount > MAX_CLICKS) {
                console.log('Safety stop reached.');
                break;
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        saveProgress();
        console.log(`Done. Saved ${entries.size} purchases to ${OUTPUT_FILE}.`);
        await browser.close();
        process.exit();
    }
})();
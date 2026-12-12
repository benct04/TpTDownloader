const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Change "E:" to match your USB drive letter
const DOWNLOAD_DIR = 'C:\TpTDownloader\downloads';

async function downloadUrl(context, url, completedFile, completedSet) {
    if (completedSet.has(url)) {
        console.log(`  Skipping (already downloaded): ${url}`);
        return true;
    }

    const page = await context.newPage();
    try {
        const downloadPromise = page.waitForEvent('download', { timeout: 60000 });

        try {
            await page.goto(url, { timeout: 120000 });
        } catch (err) {
            if (!err.message.includes('Download is starting')) {
                throw err;
            }
        }

        const download = await downloadPromise;
        const filename = download.suggestedFilename();
        await download.saveAs(path.join(DOWNLOAD_DIR, filename));

        console.log(`  Saved to USB: ${filename}`);
        fs.appendFileSync(completedFile, url + '\n');
        completedSet.add(url);
        return true;
    } catch (err) {
        console.log(`  FAILED: ${url}`);
        console.log(`  Reason: ${err.message}`);
        return false;
    } finally {
        await page.close();
        await new Promise(resolve => setTimeout(resolve, 1500));
    }
}

(async () => {
    // Make sure the USB drive is plugged in before starting
    const driveRoot = path.parse(DOWNLOAD_DIR).root;
    if (!fs.existsSync(driveRoot)) {
        console.error(`Drive ${driveRoot} not found. Plug in your USB or update DOWNLOAD_DIR.`);
        process.exit(1);
    }

    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext({
        storageState: 'tpt-session.json',
        acceptDownloads: true
    });

    const entries = JSON.parse(fs.readFileSync('download-items.json', 'utf8'));

    const completedFile = 'completed.txt';
    const completed = new Set();
    if (fs.existsSync(completedFile)) {
        fs.readFileSync(completedFile, 'utf8')
            .split('\n')
            .map(l => l.trim())
            .filter(Boolean)
            .forEach(url => completed.add(url));
    }

    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        console.log(`\n[${i + 1}/${entries.length}]`);

        if (entry.bundleUrl) {
            console.log(`Trying bundle: ${entry.bundleUrl}`);
            const bundleSuccess = await downloadUrl(context, entry.bundleUrl, completedFile, completed);

            if (bundleSuccess) {
                console.log(`  Bundle succeeded! Skipping ${entry.items.length} individual items.`);
                continue;
            }

            console.log(`  Bundle failed (likely >2GB). Falling back to ${entry.items.length} individual items...`);
        }

        for (const itemUrl of entry.items) {
            await downloadUrl(context, itemUrl, completedFile, completed);
        }
    }

    await browser.close();
})();
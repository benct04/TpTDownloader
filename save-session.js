const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({
        headless: false
    });

    const context = await browser.newContext();

    const page = await context.newPage();

    await page.goto('https://www.teacherspayteachers.com/');

    console.log('Log into TpT.');
    console.log('Press ENTER in this PowerShell window when finished.');

    process.stdin.once('data', async () => {

        await context.storageState({
            path: 'tpt-session.json'
        });

        console.log('Session saved.');

        await browser.close();

        process.exit();
    });
})();
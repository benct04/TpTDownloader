# TpT Downloader

A Playwright automation tool to collect and bulk-download your purchased resources from Teachers Pay Teachers (TpT).

## Features
- **Session persistence:** Log in once and reuse your session.
- **Smart bundle handling:** Attempts to download full bundles first; if a bundle fails (e.g., exceeds TpT's 2GB zip limit), it automatically falls back to downloading the individual items inside it.
- **Resumable downloads:** Tracks completed URLs in `completed.txt` so you can stop and resume anytime without re-downloading.
- **Custom download path:** Save files locally or directly to an external/USB drive.

## Prerequisites
- [Node.js](https://nodejs.org/) (v20 or higher)

## Setup
1. Clone this repository and navigate into the folder:
   ```bash
   git clone [https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git](https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git)
   cd YOUR-REPO-NAME
   ```
2. Install dependencies and Playwright's Chromium browser:
   ```bash
   npm install
   npx playwright install chromium
   ```

## Configuration
By default, files download to a local `downloads` folder inside the project directory. To save files directly to a USB or external drive, open `download-all.js` and edit `DOWNLOAD_DIR` near the top of the file (line 6):

```javascript
// Default (local folder):
const DOWNLOAD_DIR = path.join(__dirname, 'downloads');

// Custom folder or USB drive (Windows — use double backslashes):
const DOWNLOAD_DIR = 'E:\\TpT-Downloads';

// Custom folder or USB drive (macOS / Linux):
// const DOWNLOAD_DIR = '/Volumes/YOUR_USB/TpT-Downloads';
```

> **Note:** On Windows, always use double backslashes (`\\`) or forward slashes (`/`). Single backslashes (`\`) will be stripped out by JavaScript.

## Usage

### 1. Save Your Login Session
```bash
node save-session.js
```
A browser window will open to TpT. Log into your account, then press **Enter** in your terminal. This saves your session locally to `tpt-session.json`.

### 2. Collect Purchase Links
```bash
node collect-links.js
```
Wait for your **My Purchases** page to finish loading, then press **Enter** in your terminal. The script will paginate through your library and save all purchases (grouped by bundle) to `download-items.json`.

### 3. Download Files
```bash
node download-all.js
```
Successfully downloaded URLs are logged in `completed.txt`. If you stop the script or swap USB drives, running `node download-all.js` again will pick up right where it left off.

## Switching Accounts
To run this on a different TpT account, delete or move `tpt-session.json`, `download-items.json`, and `completed.txt`, then start again from Step 1.

## Disclaimer
This tool is intended for backing up resources you have legitimately purchased on your own account. Please respect Teachers Pay Teachers' Terms of Service and individual sellers' licensing terms.

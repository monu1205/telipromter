# LensPrompt — Free Zero-Cost Camera Teleprompter PWA

A zero-cost (`₹0`), privacy-first camera teleprompter Progressive Web App. Your script floats transparently near the top of the screen—right below your phone's front camera lens—while the browser records clean video directly from your camera stream **without** baking the script text into the saved video.

## Features
- **₹0 to build, host, and use:** Pure static HTML, CSS, and JavaScript (no backend, no paid APIs, no app store fees).
- **Lens-aligned transparent overlay:** Adjustable top offset, box height, font size, opacity, and scroll speed (`px/s`).
- **Clean local recording:** Uses `getUserMedia` + `MediaRecorder` so the saved `.mp4` / `.webm` video stays completely clean and downloads directly to your device.
- **Multi-script manager:** Save, edit, and switch scripts locally in `localStorage`.
- **Installable PWA:** Works offline after first load and can be added to your Android/iOS home screen.

## How to Publish for Free on GitHub Pages (₹0)

### Method 1: Easiest (No Git Commands Needed)
1. Create a free account at [github.com](https://github.com) and click **New repository** (e.g., `lensprompt`), set it to **Public**, and create it.
2. Click **uploading an existing file**, drag and drop all files and folders from `teleprompter-pwa/` (`index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, and the `icons/` folder), and click **Commit changes**.
3. Go to your repository **Settings → Pages**.
4. Under **Build and deployment → Source**, pick **Deploy from a branch**, select **main** and **/ (root)**, and click **Save**.
5. Wait ~1 minute—GitHub gives you a free HTTPS URL like `https://<your-username>.github.io/lensprompt/`.

### Method 2: Using Git CLI
```bash
git init
git add .
git commit -m "Initial teleprompter PWA"
git branch -M main
git remote add origin https://github.com/<your-username>/lensprompt.git
git push -u origin main
```
Then enable **Settings → Pages → main / (root)** as above.

## Using on Your Phone
- **Android (Chrome):** Open your `https://...github.io/lensprompt/` link in Chrome → allow Camera & Mic → tap **Install** (or Chrome menu → **Add to Home screen**).
- **iPhone (Safari):** Open the link in Safari → tap **Share** → **Add to Home Screen**.
- **Important:** Always open in **Chrome** or **Safari** directly (not inside WhatsApp/Instagram's in-app browser) so camera permissions and video downloads work reliably.

## Local Testing on Laptop
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` (`localhost` is treated as a secure context for camera access).

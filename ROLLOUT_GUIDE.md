# TugWatch v9.0 — Rollout Guide

Do the steps **in order**. Each step is safe to stop after.
Steps marked 🖥️ happen in Terminal (in the project folder), 🌐 in a web browser.

---

## Step 0 — Safety copy (5 min) 🌐
1. Open https://tugwatch.saarvin.in and log in as **FARAZ**.
2. **Backup → 📦 Plain JSON**. Save the file somewhere safe (not only on this PC).

## Step 1 — Turn on what the new version needs (10 min) 🌐
In **console.firebase.google.com → project `tugwatch`**:

1. **Authentication → Get started → Sign-in method → Email/Password → Enable → Save.**
   (Leave "Email link" off.)
2. **Storage → Get started.** If it asks you to upgrade to the **Blaze (pay-as-you-go)** plan, do so.
   At TugWatch's size the cost is normally ₹0–₹200/month. Set a **budget alert** (e.g. ₹500) when asked.
3. **Storage → Rules** → replace everything with the contents of `storage.rules` → **Publish**.
4. **Allow the app to read files back (CORS)** — one time:
   - Open https://console.cloud.google.com/ → choose project **tugwatch** → click the **>_ (Cloud Shell)** icon (top right).
   - Paste this and press Enter:
     ```
     echo '[{"origin":["https://tugwatch.saarvin.in","https://tugwatch.web.app","https://tugwatch.firebaseapp.com","https://localhost","capacitor://localhost","http://localhost:3000"],"method":["GET","HEAD"],"maxAgeSeconds":3600}]' > cors.json && gsutil cors set cors.json gs://tugwatch.firebasestorage.app
     ```
   (Without this, PDF previews of cloud files and the backup ZIP can't fetch them.)

**Do NOT change the Realtime Database rules yet** — that is Step 5.

## Step 2 — Deploy v9.0 (5 min) 🖥️
```
cd ~/.gemini/antigravity/scratch/deploy_tugwatch
npm run verify && npm run test:sync
git restore node_modules/.package-lock.json
git add .gitignore AGENTS.md ROLLOUT_GUIDE.md firebase.json package.json capacitor.config.json \
        database.rules.secure.json storage.rules cors.json \
        public/index.html public/desktop.html public/css public/js public/sw.js public/version.json public/vendor \
        scripts .github android ios
git commit -m "v9.0.0: safe sync, vessel-wise backups, secure sign-in, cloud storage, offline, split code"
git push
```
GitHub Actions deploys it to the live site in ~2 minutes (Actions tab shows ✅).

## Step 3 — Everyone signs in once (same day) 🌐📱
1. **Refresh every PC** (Ctrl+Shift+R). **Uninstall the old Android app** on every phone.
2. **FARAZ signs in first** with the current master password. You'll see
   "Your account now uses secure sign-in".
3. Each staff member / admin signs in once with their usual password — that creates their secure login — and is then **made to choose a new personal password** (the old ones are visible in the public GitHub history).
   Anyone still signed in from before is asked to sign in again automatically.
4. Check **Master Control → 🔐 Security Center**: every row should say **✅ Ready** and **New password ✅ Set**.
   - Someone shows "Password too short": set a new password (6+ characters) for them in Team Directory.
   - Someone who is away: set a new password for them in Team Directory and tell them — it becomes their secure login.

## Step 4 — Files move to Cloud Storage (automatic)
While a Master/Admin is signed in, attached PDFs/photos move to Cloud Storage in the background.
**Backup page → Data Safety Center** shows how many are left. "Move now" speeds it up.
When it says 0, the database is small and every device loads much faster.

## Step 5 — Lock the database (when Security Center is all ✅) 🌐
1. **Security Center → 🔒 Finish security setup (Stage 2).** This wipes every stored password.
2. A window shows the locked rules. Copy them →
   Firebase console → **Realtime Database → Rules** → replace everything → **Publish**.
   (Same rules are in `database.rules.secure.json`.)
3. Test: sign out and sign in as FARAZ and as one staff member. Open a few pages.
   If anything is wrong, paste the old rules back (`{"rules":{".read":true,".write":true}}`) and tell Claude.
4. **Change the master password** (🔒 button next to your name), because the old one was visible in the
   website code before v9.
5. For the 9 AM alert job: Firebase console → Project settings → Service accounts → **Database secrets** →
   copy the secret → GitHub repo → Settings → Secrets → Actions → **New secret** `FIREBASE_DB_SECRET`.

## Step 6 — Android app 📱
1. Open `_signing/ANDROID_SIGNING_SECRETS.txt` (in the project folder) and add the **4 secrets** it lists on GitHub
   (repo → Settings → Secrets and variables → Actions → New repository secret).
   **Back up the `_signing` folder** (e.g. a USB drive) — if the key is lost, the app can't be updated.
2. GitHub → **Actions → Build Android App (APK) → Run workflow**. After ~10 min, download the APK from the run.
   To publish a downloadable release instead: `git tag v9.0.0 && git push --tags`.
3. Install on phones (allow "Install unknown apps" once). Future updates install over the top.
4. If the repository is **private**, staff can't download from GitHub Releases — share the APK file directly
   (WhatsApp / Google Drive), or publish on Google Play (one-time US$25 developer account).

**iPhone:** open the website in Safari → Share → **Add to Home Screen** (works offline too).
A real App Store app needs a Mac with Xcode and an Apple Developer account (US$99/year): `npm run open:ios`.

---

### What changed where (for developers / AI agents)
| Area | Where |
|---|---|
| Page markup | `public/index.html` (copy in `public/desktop.html`) |
| Styles | `public/css/tugwatch.css` |
| App code | `public/js/*.js` — load order = file name order |
| Cloud sync engine | `TWSync` in `public/js/01-01-*.js` |
| Secure sign-in | `TWAuth` in `public/js/01-01-*.js` |
| Cloud Storage mover | `TWFiles` in `public/js/01-01-*.js` |
| Backups (vessel-wise ZIP, restore points) | `public/js/02-03-*.js` |
| Offline | `public/sw.js` |
| DB rules (locked) | `database.rules.secure.json` · Storage rules: `storage.rules` |
| Tests | `npm run verify` · `npm run test:sync` |

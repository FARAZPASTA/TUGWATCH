# TugWatch — Fleet Operations OS: Complete Technical Handoff

> **Target Recipient:** Incoming AI Engineering Assistant (Claude)  
> **Project Root:** `/Users/faraz/.gemini/antigravity/scratch/deploy_tugwatch`  
> **Repository:** `https://github.com/FARAZPASTA/TUGWATCH.git` (branch: `master`)  
> **Production URL:** `https://tugwatch.saarvin.in`  
> **Firebase Hosting URL:** `https://tugwatch.web.app`  
> **Firebase Project ID:** `tugwatch`  
> **Last Deployed Commit:** `550449b` (`fix(auth): dynamic header/sidebar profile isolation, prevent premature staff kickout, and fix topbar layout`)

---

## 1. PROJECT OVERVIEW

### What It Is & Who It Is For
**TugWatch** (UI branding: `v6.0 · SENTINEL`, `package.json` version `8.0.0`, mobile APK variants `v8.0.0` / `v8.5.0`) is an offline-first, real-time **Marine Fleet Operations Operating System (OS)** built for **Saarvin Marine Fleet Operations / ACE Marine** (based in Jamnagar / Sikka / Bedi / Kandla port cluster, Gujarat, India).

Its primary users are:
- **Managing Director / Master Administrator** (`FARAZ`) — full governance, security, finance, approvals, backups, user/permission management.
- **Fleet Administrators** (`admin` role) — operational, technical, crew, procurement, and financial management (subject to Master-configured locks).
- **Shore Staff / Operations Coordinators** (`staff` role, e.g., `AVESH`, `MAHEBOOB`, `SAFWAN`) — module-scoped access to daily operations, logs, fuel soundings, checklists, and material requisitions.
- **Vessel Masters & Engineers** — low-connectivity / mobile field logging (DOR, ORB, HSD fuel logs, crew sign-on, voyages).

### Main Purpose
Centralize marine tugboat & harbor craft management across technical particulars, statutory certificates/surveys, fuel (HSD) & bunker reconciliation, crew manifests/contracts/payroll, port clearances (VTMS), procurement/invoices, document life cycles, WhatsApp fleet briefings, and encrypted backups—working both online (multi-PC Firebase Realtime Database sync) and offline (`IndexedDB` / `localForage` + `localStorage`).

### Current Status
- **Works (Verified & Live on `https://tugwatch.saarvin.in`):**
  - Core desktop/responsive SPA (`public/index.html`, kept synced with `public/desktop.html`), 0 JS syntax errors across all script blocks (`npm run verify` exits `0`).
  - Authentication & role isolation for Master (`FARAZ`) and Staff (`AVESH`, `MAHEBOOB`, `SAFWAN`) against Firebase RTDB + local fallback; dynamic topbar/sidebar profile hydration (`#hdr-user-name`, `#sb-name`, `#master-settings-btn` hidden for non-master users).
  - Topbar layout (`#topbar`) restructured into Left (Title/Breadcrumb), Center (Universal Omnisearch `Ctrl+K` + Live Lunar Tide Widget), and Right (Briefing, Backup, Live Clock, Theme Toggle, Profile Card).
  - Bi-directional Firebase RTDB sync (`loadFromFirebase`, `saveToFirebase`, `syncCollectionToCloud`, `pushAllLocalDataToCloud`), `localForage` + native `IndexedDB` + `localStorage` persistence.
  - Core operational CRUD, PDF.js letterhead/drawing preview, JSZip vessel-wise ZIP export, AES-GCM 256-bit `.twbackup` export, 1-click WhatsApp fleet briefing & expiry alerts, Tally-style keyboard navigation (`Enter`, `Shift+Enter`, `Ctrl+A`, `Esc`), and multi-select batch delete toolbar (`#tw-batch-bar`).
- **Half-Done / Divergent:**
  - **Mobile / Capacitor Native Builds (`public/mobile.html`, `public/app.js`, `android/`, `ios/`):** `public/mobile.html` + `public/app.js` implement a stripped-down 6-tab mobile UI (`dashboard`, `vessels`, `certs`, `fuel`, `crew`, `more`), NOT feature-parity with the 73-page `public/index.html`. Firebase Hosting (`firebase.json`) serves `public/index.html` for all routes, while `scripts/serve.js` defaults `/` to `public/mobile.html`. Built APKs are committed/untracked in root and `public/`, while `android/` and `ios/` are untracked in Git.
  - **GitHub Actions Daily Cron (`scripts/daily_fleet_alert_cron.js`):** Fetches Firebase RTDB and builds the WhatsApp expiry report to console stdout, but **does not actually send emails (SMTP/API) or WhatsApp messages**—and still points to the legacy `asia-southeast1.firebasedatabase.app` hostname.
  - **Automated Browser E2E Tests (`scripts/test-cross-browser.js`):** Only tests Master login (`FARAZ`) over `file://`; does not test staff logins, Firebase hydration, CRUD flows, or topbar rendering.
- **Broken / Unfinished Edges (Detailed in Section 8):**
  - Several undefined function calls remain in `public/index.html` (notably `go()` called in 5 places instead of `showPage()`, `renderStaffDivisionDashboard()`, `renderDashboardStats()`, `updateTopbar()`, `openBackupManager()`, `applyBrandingToDom()`, `renderLoginHistory()`, etc.).
  - `contacts-dir` and `vendors` pages are not registered in `PAGE_HOOKS` (so clicking them in the sidebar opens empty/stale containers until a filter/search triggers a render).
  - `npm run verify` reports 58 non-blocking warnings (duplicate function declarations across legacy/patched blocks and duplicate modal element IDs).
  - Untracked WIP files (`android/`, `ios/`, `public/mobile.html`, `public/app.js`, `public/manifest.json`, `scripts/serve.js`, `.apk` binaries, `graphify-out/`) and dirty `node_modules/.package-lock.json` exist in the working tree.

---

## 2. TECH STACK

### Languages, Frameworks & Libraries
- **Frontend:** Vanilla HTML5, CSS3 (CSS custom properties, light/dark themes), Vanilla JavaScript (ES5/ES6 mix inside `<script>` tags—no bundler, no React/Vue/TypeScript).
- **Local Preview & Tooling Runtime:** Node.js `v24.18.0` / npm `11.16.0` (Node `20` in GitHub Actions).
- **Client Libraries (from `public/index.html` & `public/vendor/`):**
  - `pdf.js` `v3.11.174` (`public/vendor/pdf.min.js` + `public/vendor/pdf.worker.min.js`, CDN fallback `cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js`).
  - `JSZip` `v3.10.1` (CDN `cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js`; local `public/vendor/jszip.min.js`; `package.json` `^3.10.2`).
  - `localForage` `v1.10.0` (CDN `cdn.jsdelivr.net/npm/localforage@1.10.0/dist/localforage.min.js`; local `public/vendor/localforage.min.js`; `package.json` `^1.10.0`).
  - **Firebase JS SDK (Compat)** `v10.7.1` (`firebase-app-compat.js`, `firebase-auth-compat.js`, `firebase-database-compat.js` via `gstatic.com` + local copies in `public/vendor/`; `package.json` `^12.19.0`).
- **Fonts (`fonts.googleapis.com`):** `Plus Jakarta Sans`, `Outfit`, `Orbitron`, `VT323` (LED ticker), `JetBrains Mono` (referenced in `--fm`).
- **Mobile Wrapper (`package.json` & `capacitor.config.json`):**
  - `@capacitor/cli`, `@capacitor/core`, `@capacitor/android`, `@capacitor/ios` `^8.5.2` (installed `8.5.2`).
  - Capacitor Plugins: `@capacitor/app` `^8.1.1`, `@capacitor/network` `^8.0.1`, `@capacitor/share` `^8.0.2`, `@capacitor/splash-screen` `^8.0.2`, `@capacitor/status-bar` `^8.0.3`.
  - Android Gradle SDK targets (`android/variables.gradle`): `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`, `cordovaAndroidVersion 14.0.1`.
- **Linting & Testing (`package.json`):**
  - `@biomejs/biome` `^1.9.4` (installed `1.9.4`, configured in `biome.json`).
  - `playwright` `^1.49.1` (used in `scripts/test-cross-browser.js`).

### Database, Hosting, APIs & Third-Party Services
- **Database:** Firebase Realtime Database (`https://tugwatch-default-rtdb.firebaseio.com`, root node `/tugwatch`). Security rules in `database.rules.json` are currently open (`.read: true`, `.write: true`).
- **File Backup Storage:** Firebase Storage (`storageBucket: "tugwatch.firebasestorage.app"`), conditionally used in `uploadAttachment()` and `checkAndPerformDailyCloudBackup()`, though `firebase-storage-compat.js` is **not** loaded in `public/index.html` `<head>` (so `firebase.storage()` catches and sets `FB_STORAGE = null`!).
- **Hosting & Custom Domain:** Firebase Hosting (`tugwatch.web.app` + custom domain `https://tugwatch.saarvin.in`), configured in `firebase.json` with SPA rewrite `** -> /index.html`.
- **Client Persistence:** `localForage` (`TugWatch_Fleet_OS` / `fleet_store`), native `IndexedDB` fallback (`TugWatch_Engine_v1` / `fleetState`), and `localStorage` (`tugwatch_db_v1`, `tw_autosave_latest`).
- **Messaging / Dispatch APIs:** WhatsApp URL scheme (`https://api.whatsapp.com/send?text=...` / `?phone=...`) and Web `mailto:` / `tel:` links.
- **Cryptography:** Browser Web Crypto API (`window.crypto.subtle` PBKDF2-SHA256 100k iterations + AES-GCM 256-bit) for Sentinel auth hashing and `.twbackup` encrypted export.
- **CI/CD:** GitHub Actions (`.github/workflows/ci-cd.yml`, `.github/workflows/daily_fleet_alerts.yml`).

### Environment Variables Needed (Names Only — NO Secret Values)
- `PORT` — Optional port for `scripts/serve.js` (defaults to `3000`).
- `FIREBASE_TOKEN` / `GOOGLE_APPLICATION_CREDENTIALS` — Non-interactive auth for `firebase-tools` CLI deployments in headless/CI environments.
- `GITHUB_TOKEN` — Used by `.github/workflows/ci-cd.yml`.
- `FIREBASE_SERVICE_ACCOUNT_TUGWATCH` — GitHub Actions secret for `FirebaseExtended/action-hosting-deploy@v0` in `.github/workflows/ci-cd.yml`.

---

## 3. HOW TO RUN IT

All commands run from `/Users/faraz/.gemini/antigravity/scratch/deploy_tugwatch`.

### Install
```bash
npm install
```

### Verify Integrity & Lint
```bash
# Mandatory anti-regression & AST syntax check on public/index.html
npm run verify

# Strict Node syntax check across all <script> blocks in both index.html and desktop.html
python3 -c "
import re, subprocess, sys
for fname in ['public/index.html', 'public/desktop.html']:
    with open(fname, 'r', encoding='utf-8') as f:
        html = f.read()
    for i, s in enumerate(re.findall(r'<script(?:\s+[^>]*)?>(.*?)</script>', html, flags=re.DOTALL)):
        if s.strip():
            p = subprocess.run(['node', '--check'], input=s.strip(), text=True, capture_output=True)
            if p.returncode != 0:
                print(fname, i, p.stderr); sys.exit(1)
    print(fname, 'OK')
"

# Optional Biome check (note: huge inline HTML file may produce many formatting warnings)
npx @biomejs/biome check public/app.js scripts/
```

### Run Locally
```bash
# Starts local HTTP server on 0.0.0.0:3000 (LAN IP printed for phone testing)
npm start
# or: node scripts/serve.js
```
Note on local server routes (`scripts/serve.js`):
- `http://localhost:3000/` or `/mobile` → serves `public/mobile.html`
- `http://localhost:3000/desktop` → serves `public/desktop.html`
- `http://localhost:3000/index.html` → serves the full production SPA (`public/index.html`)

### Test
```bash
# Cross-browser Playwright test (Master login on Chromium, Firefox, WebKit)
npm run test:browsers

# Dry-run daily alert cron locally
node scripts/daily_fleet_alert_cron.js
```

### Build (Android / iOS via Capacitor)
```bash
# Sync public/ into native projects
npm run cap:sync

# Build Android debug APK (requires Android SDK configured in android/local.properties)
npm run build:apk

# Open native IDEs
npm run open:android
npm run open:ios
```

### Deploy to Firebase Hosting (Production)
```bash
# Always keep desktop.html synced if index.html changed
cp public/index.html public/desktop.html

# Verify + Deploy
npm run verify
rm -rf .firebase && npx -y firebase-tools@latest deploy --only hosting

# Or combined script from package.json:
npm run deploy:safe
```

### Database / Seed Data / Config Setup
- Firebase config is embedded in `FIREBASE_CONFIG` (`public/index.html` line `9388`) and linked via `.firebaserc` (`default: "tugwatch"`) and `firebase.json`.
- No manual DB migration is required: on first boot, `DB` initializes default arrays (`DB.accounts`, `DB.users`, `DB.tideLocs`, `DB.companies` with default `ACE Marine`) and `initFirebase()` fetches `tugwatch` from RTDB (`https://tugwatch-default-rtdb.firebaseio.com/tugwatch.json`).
- Note: `.gitconfig` in `/Users/faraz/.gitconfig` may fail inside restricted sandboxes (`Operation not permitted`); pass `GIT_CONFIG_GLOBAL=/dev/null` for read-only git commands if sandboxed, or run outside sandbox for `git push` / `firebase deploy`.

---

## 4. FOLDER & FILE STRUCTURE

```text
deploy_tugwatch/
├── AGENTS.md                        # Core architectural & AI agent safety manual
├── GEMINI.md                        # Antigravity workspace metadata notes
├── README.md                        # Public repository overview & links
├── HANDOFF.md                       # This technical handoff document
├── package.json                     # npm scripts, Capacitor & dev dependencies
├── package-lock.json                # Locked dependency tree
├── biome.json                       # Biome formatter/linter configuration
├── firebase.json                    # Firebase Hosting (`public/`) & RTDB rules config
├── database.rules.json              # Firebase RTDB security rules (currently open read/write)
├── .firebaserc                      # Maps default Firebase project alias to `tugwatch`
├── capacitor.config.json            # Capacitor native wrapper config (`in.saarvin.tugwatch`)
├── .gitignore                       # Ignores node_modules/, .firebase/, *.bak, .DS_Store
├── TugWatch-v8.0.0-debug.apk        # Built Android debug APK artifact (untracked)
├── TugWatch-v8.5.0-enterprise.apk   # Built Android enterprise APK artifact (untracked)
├── .agents/
│   ├── rules/maritime-engineering.md# Workspace rule: key-based merging & dual persistence
│   └── skills/                      # Installed workspace skills (code-review-graph, polycodegraph)
├── .github/
│   └── workflows/
│       ├── ci-cd.yml                # Runs `npm run verify` & deploys Hosting on push to master
│       └── daily_fleet_alerts.yml   # Daily 03:30 UTC (09:00 IST) expiry scan cron workflow
├── public/                          # Firebase Hosting & Capacitor `webDir`
│   ├── index.html                   # PRIMARY SOURCE: 40,484-line monolithic SPA (HTML+CSS+JS)
│   ├── desktop.html                 # Exact mirror of `public/index.html` for `/desktop` route
│   ├── mobile.html                  # Standalone mobile-first 6-tab shell (untracked WIP)
│   ├── app.js                       # Extracted 3,391-line JS engine for `mobile.html` (untracked WIP)
│   ├── manifest.json                # PWA manifest (`TugWatch — Marine Fleet OS`)
│   ├── tugwatch-v8.0.0.apk          # Downloadable APK hosted under `public/` (untracked)
│   ├── tugwatch-v8.5.0.apk          # Downloadable APK hosted under `public/` (untracked)
│   └── vendor/                      # Offline/same-origin copies of Firebase 10.7.1, JSZip, localForage, PDF.js 3.11.174
├── scripts/
│   ├── serve.js                     # Zero-dep Node HTTP preview server (port 3000)
│   ├── verify-integrity.js          # AST syntax, duplicate fn/ID, and Firebase URL scanner
│   ├── test-cross-browser.js        # Playwright Chromium/Firefox/WebKit login test
│   └── daily_fleet_alert_cron.js    # Daily Node expiry scanner querying Firebase RTDB
├── android/                         # Generated Capacitor Android Gradle project (untracked)
├── ios/                             # Generated Capacitor iOS Xcode project (untracked)
└── graphify-out/                    # Knowledge graph analysis output (`graph.json`, `GRAPH_REPORT.md`)
```

---

## 5. ARCHITECTURE & DATA FLOW

### System Connectivity
```text
Browser UI (public/index.html)
  ├── Local Cache Layer (Instant Boot & Offline Resilience)
  │     ├── localForage (`TugWatch_Fleet_OS` / `fleet_store` -> `tugwatch_master_db`)
  │     ├── Native IndexedDB fallback (`TugWatch_Engine_v1` / `fleetState`)
  │     ├── localStorage (`tugwatch_db_v1`, `tw_autosave_latest`, `tw_col_<col>`, `tw_offline_queue`)
  │     └── sessionStorage (`tw_session_user`, `tw_recent_errors`)
  │
  ├── Cloud Layer (Firebase `tugwatch` Project)
  │     ├── Firebase SDK RTDB (`tugwatch-default-rtdb.firebaseio.com/tugwatch`)
  │     │     ├── Initial full pull: `loadFromFirebase()` via `.once('value')`
  │     │     ├── Realtime push listeners: `setupGranularRealtimeListeners()` across ~78 collections
  │     │     ├── Throttled delta writes: `saveToFirebase()` (guarded by `_cloudHydrated`)
  │     │     └── Full node replacement: `syncCollectionToCloud(col)` via `.set()` + REST PUT
  │     ├── Direct REST API (`fetch('https://tugwatch-default-rtdb.firebaseio.com/tugwatch.json')`)
  │     │     └── Used by `doLogin()` for live credential check & `syncCollectionToCloud()` PUT
  │     └── Cloud Backup Snapshots (`/tugwatch/backups/snapshot_<ts>`, `latest_meta`, `history`)
  │
  └── External Integrations
        ├── WhatsApp API (`https://api.whatsapp.com/send?text=...`)
        └── GitHub Actions Cron (`scripts/daily_fleet_alert_cron.js` -> Firebase REST GET)
```

### Key State & Sync Lifecycle
1. On `DOMContentLoaded` (`L9698` & `L25053`):
   - `initFirebase()` initializes Firebase App/Auth/DB (`FB_READY = true`) and triggers `loadFromFirebase()`.
   - `restoreUserSession()` checks `sessionStorage.getItem('tw_session_user') || localStorage.getItem('tw_session_user')`, populates `CU`, reveals `#app`, and runs `updateRoleVisibility()` + `afterLoginHydration()`.
   - `updateClock()`, `renderLiveTickerBar()`, `renderTides()`, and mobile hamburger/overlay are initialized.
   - After `800ms`, `checkAndSendCertificateEmailAlerts()`, `checkAndPerformDailyCloudBackup()`, `flushOfflineSyncQueue()`, and `setupGranularRealtimeListeners()` execute.
2. On user mutation:
   - Feature code mutates `DB.<collection>`, stamps new objects with `meta({...})` (`_by`, `_role`, `_ts`) and `uid()`, calls `saveDB()` (and sometimes `syncCollectionToCloud(col)` for authoritative deletion sync), and logs via `audit(msg, color)`.
   - `saveToFirebase()` refuses to run unless `_cloudHydrated === true` (prevents an empty initial browser from wiping cloud data). It deliberately excludes `accounts`, `users`, and `dynamicAdmins` (`L9918`) so non-master browsers don't overwrite user credentials during regular saves.

### Main Data Models / Schemas (in `DB`)
All records typically include `id` (`uid()` -> `'_' + random base36`) and `meta()` fields (`_by`, `_role`, `_ts`):
- **`DB.vessels[]`**: `{ id, name, type, imo, callsign, yardno, len, lwl, bre, hgt, dra, scandraft, grt, nrt, dwt, flag, portreg, status, built, builder, hp, engmodel, bp, spd, gearbox, rudder, steer, sha, shaThk, pro, fireEquip, winches/windlass/towhook/chain/anchor, tankFuel, tankFw, accommodation, nav/radio equipment (radar/gps/ais/vhf/echo/epirb/sart), stationed, drydock, gdrive, dgcount/dg1..3, hmInsurer/hmPolicy/insurer/policy/insval/insexp, piClub/piPolno/piSumUsd/piExpiry, photos[], photoNextDue, drawings[], mandatoryDocs, bypass }`
- **`DB.crew[]`**: `{ id, name, role, vessel, crewno, indos, cdc, mob, station, dob, son, coc, cexp, mexp, pexp, sal, aadhar, bank: { bank, acc, ifsc, holder, branch, upi } }`
- **`DB.certs[]`**: `{ id, name, vessel, issue, expiry, auth, file, fileData }`
- **`DB.maint[]`**: `{ id, vessel, type, desc, done, next, hrs, cost, ... }`
- **`DB.defs[]`** (Deficiencies): `{ id, vessel, sev, desc, src, date, assign, status ('Open'|'Resolved'), _resolved_by }`
- **`DB.voyages[]`**: `{ id, vessel, dep, arr, from, to, dist, fuel, master, masterMob, poc2, poc3, statusNote, cargo, remarks, charter, ndc, portDocs, bypass }`
- **`DB.hsd{}`**: Keyed by `vesselId`, containing opening/closing soundings, engine running hours, fuel trips (`trips[]`).
- **`DB.bunkerReceipts[]`**: `{ id, date, vessel, receiptNo, supplier, grade, qty, rate, total, gst, vehicle, driver, rem, docFile, docData }`
- **`DB.accounts[]` / `DB.users[]` / `DB.dynamicAdmins[]`**: `{ id, name, username, password, role ('admin'|'staff'), desig, phone, whatsapp, email, emergencyContact, address, documents[], permissions[], createdAt }`
- **`DB.companies[]`**: `{ id, name, address, email, phone, website, logo, letterheadImage, stampImage, bankAccounts[], gst/msme/pan attachments, active }`
- **`DB.invoices[]`**: Invoice number (`no`), `clientName`, line items, taxes, `total`, linked company/bank mandate.
- **`DB.docCycles[]`**: `{ id, title, vessel, steps: [{ title, desc, docs, formatTitle, formatBody }], ... }` (mirrored into `DB.letterFormats[]`).
- **`DB.recentDeletions[]` / `DB.adminRequests[]`**: Soft-delete recycle bin & staff deletion approval workflow.
- **Additional Active Collections (~78 synced):** `materials`, `requests`, `stockMoves`, `equipMoves`, `partSpecs`, `workOrders`, `purchaseOrders`, `vesselPOs`, `vendors`, `purchases`, `equipChanges`, `salaries`, `salary_settings`, `paymentAdvices`, `bankStatements`, `expenses`, `portDues`, `quotations`, `quotationFormats`, `dorEntries`, `orbEntries`, `vtmsLog`, `vtmsDirectory`, `checklistRecords`, `checklistTemplates`, `docSubmissions`, `drydocks`, `plasticLog`, `classDieselReports`, `portalVault`, `complianceUploads`, `complianceReminders`, `letterFormats`, `incidents`, `crewContracts`, `contractTemplates`, `crewNOK`, `crewMovements`, `exCrew`, `leaveRecords`, `leaveBalance`, `officeStaff`, `prevOfficeStaff`, `hireRequests`, `vehicles`, `visits`, `visitTemplates`, `contactsDir`, `voyageContacts`, `tempMasters`, `drillRecords`, `changeLog`, `log`, `taskList`, `vaultFolders`, `vaultDocs`, `letterheadVault`, `companyVaultLog`, `tides`, `tideCharts`, `tideLocs`, `alertContacts`, `notifications`, `activityLog`, `loginHistory`, `threads`, `signOnLog`, `disabledAdmins`, `adminOverrides`, `masterConfig`, `acknowledgedAlerts`.

### Routes / Pages (SPA Views)
`public/index.html` uses client-side view switching via `showPage(page)` (`L11621`), toggling `.page.on` on `<div class="page" id="p-<page>">` and running `PAGE_HOOKS[page]`. There are **73** `.page` containers (48 core modules mapped in `ALL_SYSTEM_MODULES` at `L38313` + governance/utility sub-views):
- **Overview & Governance:** `dashboard`, `godpanel`, `users`, `companies`, `categories`, `seclog`, `activity`, `actlog`, `backup`, `trash`, `passwords`
- **Fleet & Operations:** `vessels`, `voyage`, `running-hours`, `dor`, `jobs`, `checklist`, `tides`, `vtms`, `visit`, `monthly-report`
- **Compliance & Safety:** `certificates`, `ins-calendar`, `deficiency`, `drills`, `incidents`, `orb`, `compliance`, `alerts`, `email-alerts`
- **Fuel & Bunker:** `fuel`, `bunker`, `hsd-balance`, `fuel-intel`, `hsd-compare`
- **Engineering & Spares:** `maintenance`, `drydock`, `spares`, `equip-register`, `part-specs`, `workorders`
- **Crew & HR:** `crew`, `ex-crew`, `hiring`, `contracts`, `nok`, `leave`, `salary`, `signin-register`, `tasklist`
- **Logistics, Procurement & Finance:** `mat-request`, `mat-provided`, `vendors`, `vendor-banks`, `quotations`, `po-module`, `invoices`, `payment-advices`, `bank-statements`, `financials`, `staff-expenses`, `expenses`, `port-dues`, `vehicles`, `office-staff`, `contacts-dir`, `reports`
- **Documents & Correspondence:** `doc-cycles`, `vault`, `doc-submissions`, `letters`, `letterhead-vault`, `doccenter`

### Authentication & User Roles
- **Auth Flow (`doLogin()` at `L11422` & `findUserInDataset()` at `L11350`):**
  1. Checks Master credentials against `DB.masterUsername` / `MASTER.username` (`FARAZ`) and `DB.masterPass` / `MASTER.password` (defined at `L10827` / `L38124`) or PBKDF2 hash via `checkPassword()`.
  2. For non-master users, performs `fetch('https://tugwatch-default-rtdb.firebaseio.com/tugwatch.json?t=' + Date.now(), { cache: 'no-store' })` to authenticate against live cloud `accounts`, `users`, and `dynamicAdmins` (whitespace-trimmed, uppercase username, exact or case-insensitive password or hash match). Updates `DB.accounts`/`DB.users`/`DB.dynamicAdmins` locally.
  3. Falls back to offline `loadDB()` + `findUserInDataset(DB, u, p)` if offline.
  4. Calls `completeLoginSuccess(found)` -> stores `CU` in `sessionStorage('tw_session_user')`, shows `#app`, calls `afterLoginHydration()` and `loadFromFirebase()`.
- **Roles:**
  - `master`: Full root access (`FARAZ`). Only role allowed to see `#master-settings-btn` (`👑 Master Governance`), `godpanel`, export locks, and unconditional delete authority.
  - `admin`: Fleet Administrator created by Master in `DB.accounts`/`DB.dynamicAdmins`. Can access operational/financial modules unless restricted in `DB.masterConfig.adminPagePerms` or `DB.masterConfig.exportLocked`.
  - `staff`: Shore Staff (`AVESH`, `MAHEBOOB`, `SAFWAN`, etc.). Sees `ALWAYS_VISIBLE_PAGES` + pages in `CU.permissions[]`. Blocked from `godpanel`, `companies`, `users`, `seclog`, `financials`, `backup` (plus `STAFF_NEVER_SEE`). Read-only protections apply to `STAFF_READONLY_PAGES` unless explicitly permitted; deletions require admin approval via `requestStaffDeletion()`.
- **Sentinel Security Engine v3.0 (`L10623`):** Provides PBKDF2-SHA256 (`TW_SALT_PREFIX`, `TW_PEPPER`), HMAC session token helpers, browser fingerprint binding, and progressive login lockout tracking (`LOGIN_ATTEMPTS`, `LOGIN_LOCKOUT_UNTIL`). Note: `DB.accounts` currently stores plaintext staff passwords in Firebase RTDB for Master viewing/reset convenience (initial baseline defaults in `public/index.html` `L10094-10157`).

---

## 6. FEATURES

### Complete & Production-Active (in `public/index.html`)
- **Multi-Role Auth & Master Governance Center (`godpanel`):** Unified Team Directory (`DB.accounts`), KYC file attachments, 48-module categorized permission presets, Admin export locking, login history.
- **Vessels & Technical Matrix (`vessels`):** Full vessel particulars, photos, technical drawings/blueprints uploader, mandatory cert registry, vessel history log.
- **Statutory Certificates & Alerts (`certificates`, `ins-calendar`, `alerts`):** Expiry calculation (`<=30d`, `<=7d`, expired), expiry calendar, automated in-app digest, 1-click WhatsApp expiry broadcast & single-cert notice.
- **1-Click WhatsApp Fleet Morning Briefing:** Compiles active fleet status, fuel ROB, master on duty, and expiring certs with contact picker and `api.whatsapp.com` launcher.
- **Fuel, Bunker & Engineering (`fuel`, `bunker`, `hsd-balance`, `fuel-intel`, `hsd-compare`, `running-hours`, `maintenance`, `drydock`, `spares`, `equip-register`, `part-specs`, `workorders`):** Sounding logs, BDN receipts with cloud sync, fuel consumption analytics, spare parts stock deductions.
- **Marine Navigation & Compliance Logs (`voyage`, `dor`, `orb`, `vtms`, `checklist`, `drills`, `incidents`, `deficiency`, `tides`):** Real-time Lunar Tide Engine (Sikka, Bedi, Rozi, Kandla, Navlakhi, Mundra, Sanghi) with topbar mini-widget, VTMS station directory, MARPOL ORB Part I.
- **Crew & HR (`crew`, `ex-crew`, `hiring`, `contracts`, `nok`, `leave`, `salary`, `signin-register`, `office-staff`):** Crew roster, bank details, contracts, sign-on register, payroll.
- **Procurement, Finance & Commercial (`mat-request`, `mat-provided`, `vendors`, `vendor-banks`, `quotations`, `po-module`, `invoices`, `payment-advices`, `bank-statements`, `expenses`, `staff-expenses`, `port-dues`, `vehicles`):** Multi-bank company profiles (`ACE Marine`), printable invoices, bank mandates, and IMO crew lists on company letterhead.
- **Document Vault, Cycles & Letterheads (`vault`, `doc-cycles`, `doc-submissions`, `letters`, `letterhead-vault`, `doccenter`):** Structured workflows (e.g., Voyage & Mobilization Clearance), PDF.js in-page canvas preview + local worker (`vendor/pdf.worker.min.js`), dual-store letter templates.
- **Universal Omnisearch (`Ctrl+K` / `⌘K`):** Searches across modules, letters, DOR, ORB, VTMS, companies, banks, invoices, and fleet records.
- **Live LED Fleet Alert Ticker (`#fleet-live-ticker-bar`):** Configurable marquee for allocated tasks, work orders, fuel ROB, certs, and materials.
- **Tally-Style Keyboard Navigation & Batch Delete:** `Enter` / `Shift+Enter` form traversal, auto-select on focus, `Ctrl+A` modal save, `Esc` close, and multi-select batch deletion (`#tw-batch-bar`).
- **Backup, Disaster Recovery & Recycle Bin (`backup`, `trash`):** Offline JSON export, Firebase Cloud Snapshot push/restore, Vessel-wise ZIP archive (`JSZip`), AES-GCM 256-bit encrypted `.twbackup` container + 8:00 PM browser scheduler, `recentDeletions` recycle bin.
- **PWA Offline Service Worker (`L35788`):** Registers inline Blob/cache strategy over HTTP/HTTPS.

### Partially Built / Incomplete
- **Mobile Shell (`public/mobile.html` + `public/app.js`):** Only covers 6 simplified views (`dashboard`, `vessels`, `certs`, `fuel`, `crew`, `more`); lacks the 73 desktop modules, Master Governance, Document Cycles, Invoices, etc., and is not wired as the Firebase Hosting entry point.
- **Native Android & iOS Projects (`android/`, `ios/`):** Capacitor projects generated and debug APKs built, but not committed to Git, no `google-services.json` push notification setup (`android/app/build.gradle` L47-53), and release signing not configured.
- **Daily Automated Email/WhatsApp Cron (`scripts/daily_fleet_alert_cron.js`):** Builds the expiry digest text and lists configured recipients, but **has no SMTP (`nodemailer`/SendGrid/Resend) or WhatsApp Business API delivery implementation**—currently logs output only to GitHub Actions console.
- **Firebase Cloud Storage Uploads (`FB_STORAGE`):** `uploadAttachment()` (`L9724`) and `checkAndPerformDailyCloudBackup()` (`L9551`) rely on `FB_STORAGE`, which stays `null` because `firebase-storage-compat.js` is missing from `<head>`. Attachments instead fall back to Base64 inside JSON objects in RTDB / IndexedDB.
- **Admin Activity & Login History Sub-Views (`renderLoginHistory`, `renderAdminActivity`, `renderExportLockSettings`, `renderAnnouncementField`):** Referenced in Master Control handlers (`L28945`, `L38112`) but missing implementation functions.

---

## 7. CHANGES MADE IN ANTIGRAVITY

### Chronological Summary of Major Work (Git History + Current Session)
1. **Persistence & Sync Hardening (`17d4a96` → `827a645` → `4040f79` → `2bdba6f`):**
   - Added dual-layer persistence (`localForage` + native `IndexedDB` + `localStorage` fallback with image pruning) to eliminate Safari 5MB quota errors.
   - Added `_cloudHydrated` guard to stop fresh/empty browsers from overwriting Firebase cloud collections on boot.
   - Added `syncCollectionToCloud()` using both REST `PUT` and Firebase SDK `.set()` to fix the "ghost deletion" bug where `.update()` left deleted array items behind; implemented `DB.recentDeletions` recycle bin and staff deletion approval (`25a4796`).
2. **Database URL & Auth Reliability Fixes (`a8586b4`, `cf1d2f1`, `550449b`):**
   - **Decision & Fix:** Corrected Firebase RTDB endpoint in `public/index.html` from regional `.asia-southeast1.firebasedatabase.app` (which caused network/CORS/lookup issues or credential mismatches in `doLogin()`) to `https://tugwatch-default-rtdb.firebaseio.com`.
   - **Decision & Fix (`550449b`):** Fixed a critical bug where logging in as staff (`SAFWAN`) displayed `Faraz` / `MASTER ADMIN` and `👑 Master Governance`. Cause: (a) `public/index.html` had hardcoded static fallback strings (`Faraz`, `MASTER ADMIN`, `Admin`) and unhidden `#master-settings-btn`; (b) `loadFromFirebase()` omitted `'accounts'`, `'users'`, `'dynamicAdmins'` from `arrayCollections`, causing object-keyed cloud snapshots to fail array checks and trigger premature `doLogout()` kick-out, leaving the static DOM `"Faraz"` visible. Fixed by neutralizing HTML placeholders (`—`, `display:none`), adding account collections to `arrayCollections`, guarding kick-out with `_cloudHydrated`, adding `SAFWAN` to baseline `DB.accounts`/`DB.users`, and calling `updateRoleVisibility()` early.
   - **Decision & Fix (`550449b`):** Removed undefined `renderStaffDashboard()` call in `renderDashboard()` (`L25901`) that threw `ReferenceError` and crashed dashboard/top-panel rendering for all staff users (`AVESH`, `MAHEBOOB`, `SAFWAN`), and restructured `#topbar` into a responsive 3-zone flex layout (`topbar-left`, `topbar-center`, `topbar-actions`) to stop overflow/wrapping collisions.
3. **Enterprise Feature Additions:**
   - Company Letterhead graphic/stamp uploads + multi-bank accounts + local `PDF.js` worker (`3d92df1`, `546a876`).
   - Document Life Cycles + Voyage & Mobilization Clearance + structured Vault upload (`a86572e`, `851435a`, `0575910`).
   - Universal Omnisearch across 48 modules (`c006620`, `0575910`).
   - AES-GCM 256-bit `.twbackup` encrypted export & 8:00 PM browser backup scheduler (`317cbb3`).
   - Tally-style keyboard navigation (`74d3c45`), multi-select batch delete bar (`8401e5a`), 1-Click WhatsApp briefing & Disaster Recovery modal.
   - Standalone mobile shell (`public/mobile.html`, `public/app.js`), Node preview server (`scripts/serve.js`), and Capacitor Android/iOS setup (currently untracked in git).

---

## 8. KNOWN BUGS & ISSUES

All items below were directly observed in the current files:

1. **Undefined `go()` Navigation Helper (`public/index.html`):**
   - `go()` is called at `L2544` (`trash` nav), `L2549` (`backup` nav), `L3069` (`Contacts` button), `L29592`, `L40042` (`navigate(pageId)`), and `L40277` (`raiseDeficiencyFromIncident()`), but **`function go` does not exist anywhere**. Sidebar clicks only work by accident because the delegated document click listener (`L11640`) runs `showPage(page)`, while `L3069` and `L40277` fail with `ReferenceError: go is not defined`.
2. **Missing `PAGE_HOOKS` for `contacts-dir` and `vendors` (`public/index.html`):**
   - Among 73 `.page` views, 71 have `PAGE_HOOKS` entries, but `contacts-dir` (`L3439`) and `vendors` (`L3482`) do not. Navigating to them does not automatically call `renderContactsDir()` or `renderVendors()`.
3. **Missing Functions Called in Existing Code (`public/index.html`):**
   - Realtime listener (`L9682-9690`) checks `typeof`, yet calls missing names: `renderPOs` (actual name: `renderPO`), `renderTideModule` (actual name: `renderTides`), `renderDashboardStats`, `renderStaffDivisionDashboard`.
   - Other missing referenced functions: `openBackupManager` (`L29013`), `applyBrandingToDom` (`L28754`, `L28764`, `L30054`), `renderLoginHistory` (`L28945`, `L38112`), `renderAdminActivity`, `renderExportLockSettings`, `renderAnnouncementField`, `updateTopbar` (`L34574`), `renderMaterials` (`L36770`), `promptRestoreConfirmation` (`L40303`, `L40354`).
4. **`SAFWAN` Missing from `findUserInDataset()` `coreDefaults` (`public/index.html` `L11384`):**
   - While `SAFWAN` was added to `DB.accounts`/`DB.users` (`L10116`, `L10148`), `coreDefaults` inside `findUserInDataset()` only lists `AVESH` and `MAHEBOOB`. If a new device is completely offline before `loadFromFirebase()` runs, `SAFWAN` won't be in `coreDefaults` unless already in `DB.accounts` (which `loadDB()` may overwrite with old localStorage).
5. **Realtime Listener Overwrites Arrays Directly vs `AGENTS.md` Rule (`public/index.html` `L9629-9632`):**
   - `setupGranularRealtimeListeners()` assigns `DB[col] = cloudArr;` directly instead of performing non-destructive `id`-based merging as mandated in `AGENTS.md` Rule 1. Concurrent edits on two PCs to different records in the same second can clobber unsynced local additions.
6. **58 Duplicate Function & Element ID Warnings (`npm run verify`):**
   - `scripts/verify-integrity.js` passes with `0` critical errors but flags **43 duplicate function declarations** across `public/index.html` (e.g., `shareViaWhatsApp`, `allAdmins`, `editMyProfile`, `renameStaffUser`, `onFilePick`, `openSearchPanel`, `openNewCycle`/`saveCycle`/`renderDocCycles`, `renderUsers`, `renderGodPanel`, `renderMasterGovernanceCenter`, `openEditAccountModal`, `saveCompanyProfileV8`, `exportFullDatabaseBackup`)—meaning whichever declaration appears last in the file silently shadows the earlier one.
   - Flags **15 duplicate HTML IDs** across edit modals (e.g., `v-company` at `L4871` & `L15887`; `ed-vessel` 7 times; `ed-name`, `ed-desc`, `ed-cost`, `ed-date` 3 times; `sc-action-val` 3 times).
7. **Firebase Storage SDK Not Loaded (`public/index.html` `<head>`):**
   - `firebase-storage-compat.js` is omitted from `<head>`, so `FB_STORAGE` is always `null`. Cloud file uploads and `checkAndPerformDailyCloudBackup()` cannot write to Storage buckets and fall back to Base64 in RTDB/IDB (which bloats the RTDB JSON payload).
8. **Legacy RTDB Hostname & Stubbed Delivery in Cron Worker (`scripts/daily_fleet_alert_cron.js`):**
   - `L13` still points to `https://tugwatch-default-rtdb.asia-southeast1.firebasedatabase.app/tugwatch.json` instead of `https://tugwatch-default-rtdb.firebaseio.com/tugwatch.json`.
   - Does not send actual emails or WhatsApp messages—only logs to stdout.
9. **Playwright Test `scripts/test-cross-browser.js` Uses `file://` & Minimal Assertions:**
   - Opens `file://.../public/index.html` (where Service Worker and Firebase network behavior differ from `https://`) and only tests `FARAZ` login.
10. **Open RTDB Security Rules (`database.rules.json`):**
    - Both `.read` and `.write` are set to `true` publicly with plaintext staff passwords in `/tugwatch/accounts` and `/tugwatch/users`.
11. **`public/desktop.html` Sync Requirement & Untracked Repo Artifacts:**
    - `public/index.html` and `public/desktop.html` are full 2.41 MB duplicates that must remain identical manually.
    - `verify-integrity.js` only scans `public/index.html`, not `desktop.html`, `mobile.html`, or `app.js`.
    - `node_modules/.package-lock.json` is dirty in git, and `android/`, `ios/`, `public/mobile.html`, `public/app.js`, `.apk` binaries, `scripts/serve.js`, and `graphify-out/` are untracked.
    - `AGENTS.md` mentions `public/404.html`, which does not exist (`firebase.json` rewrites `**` to `/index.html`).

---

## 9. PENDING CHANGES / TODO

In priority order:

1. **P0 — Fix Remaining Broken Navigation & Missing Render Hooks (`public/index.html`):**
   - Define `window.go = window.showPage;` (so all `onclick="go(...)"` buttons, `navigate()`, and `raiseDeficiencyFromIncident()` work without `ReferenceError`).
   - Add `'contacts-dir': 'renderContactsDir'` and `'vendors': 'renderVendors'` to `PAGE_HOOKS`.
   - Fix mismatched listener calls (`renderPO`, `renderTides`) and either implement or clean up calls to `applyBrandingToDom`, `renderLoginHistory`, `openBackupManager`, `updateTopbar`, `promptRestoreConfirmation`.
   - Add `SAFWAN` to `coreDefaults` inside `findUserInDataset()` (`L11384`) or remove hardcoded `coreDefaults` once RTDB accounts are guaranteed cached.
2. **P0 — Verify Live Staff & Topbar Experience End-to-End:**
   - Extend `scripts/test-cross-browser.js` (against `npm start` / HTTP server, not just `file://`) to verify:
     - `FARAZ` login shows `Faraz` / `MASTER ADMIN` and `#master-settings-btn` visible.
     - `SAFWAN`, `AVESH`, `MAHEBOOB` logins show their own name, `STAFF USER`, green avatar, `#master-settings-btn` hidden, dashboard rendered with 0 console errors, and topbar single-row alignment without overflow.
3. **P1 — Clean Up Git Working Tree & Mobile/Capacitor Strategy:**
   - Decide with the user whether `public/mobile.html`, `public/app.js`, `scripts/serve.js`, `android/`, and `ios/` should be committed to `master` (keep `.apk` files out of Git or in GitHub Releases; discard accidental changes to `node_modules/.package-lock.json`).
   - Bring `public/mobile.html` / `public/app.js` up to date with `public/index.html` auth/RTDB URL/role isolation fixes if mobile builds are actively distributed.
4. **P1 — Eliminate Duplicate Function Declarations & Duplicate Modal IDs:**
   - Consolidate the 43 duplicate functions (`editMyProfile`, `openEditAccountModal`, `renderGodPanel`, `saveCompanyProfileV8`, `openSearchPanel`, `docCycles` helpers, etc.) and 15 duplicate DOM IDs (`v-company`, `ed-*`, `sc-action-val`) flagged by `npm run verify`.
5. **P2 — Fix Daily Alert Cron & Firebase Storage:**
   - Update `FIREBASE_DB_URL` in `scripts/daily_fleet_alert_cron.js` to `https://tugwatch-default-rtdb.firebaseio.com/tugwatch.json` and integrate an email/WhatsApp provider (e.g., Nodemailer SMTP or Meta/Twilio WhatsApp API via GitHub Secrets) if automated unattended dispatch is still desired.
   - Add `firebase-storage-compat.js` (`10.7.1`) to `<head>` (and `public/vendor/`) if cloud binary file attachments & daily Storage backups are to be activated.
6. **P2 — Hardening & Security:**
   - Migrate plaintext passwords in `DB.accounts` / `DB.users` to PBKDF2 hashes (`hashPassword`) where feasible (currently kept plaintext in part because Master Governance displays/edits passwords) and tighten `database.rules.json` when moving from custom RTDB auth to Firebase Auth tokens.
   - Update `AGENTS.md` Rule 1 or `setupGranularRealtimeListeners()` (`L9629`) so real-time updates truly do key-based non-destructive merging (`id` / `username`) rather than array replacement.

---

## 10. CONVENTIONS & RULES

### Coding Style & Naming Patterns
- **Single-File Monolith (`public/index.html`):** All CSS, HTML pages/modals, and JS modules live in `public/index.html` (mirrored identically to `public/desktop.html`). Always copy `public/index.html` → `public/desktop.html` before committing/deploying.
- **Vanilla JS Style:** Primarily ES5/ES6 global functions (`function ...`, `var ...`, `$(id)` shorthand for `document.getElementById`, `val(id)`, `num(id)`, `esc(s)` for HTML escaping, `uid()` for IDs, `meta(obj)` for `_by`/`_role`/`_ts`, `fmt(n)` for `en-IN` numbers). Expose interactive handlers invoked by HTML `onclick` attributes on `window.*`.
- **Biome Rules (`biome.json`):** 2-space indentation; `noRedeclare: error`, `noDuplicateParameters: error`, `noUnusedVariables: warn`.
- **Username Normalization:** Usernames are normalized with `.trim().toUpperCase().replace(/^@/, '')` across login and account forms.

### Design & UI Rules
- **Theme Variables (`public/index.html` `L76-104`):**
  - **Light Theme (`:root`):** Facebook-inspired clean slate: `--s0: #f0f2f5`, `--s1/#bg1: #ffffff`, `--accent: #1877f2`, `--ok: #00a651`, `--warn: #e67700`, `--err: #fa3e3e`, `--info: #7b68ee`, `--t1: #1c1e21`, `--t2: #65676b`, `--b1: #dadde1`.
  - **Dark Theme (`[data-theme="dark"]`):** Deep navy: `--s0: #0a0f1a`, `--s1/#bg1: #111827`, `--s2/#bg2: #1a2235`, `--accent: #4a9eff`, `--ok: #22c55e`, `--warn: #f59e0b`, `--err: #f87171`, `--t1: #f0f4ff`.
  - **Mobile Theme (`public/mobile.html`):** `--bg-main: #060D1A`, `--bg-card: #0D1B2E`, `--accent: #0284C7`, `--accent-light: #38BDF8`.
- **Fonts:** Primary `--ff: 'Plus Jakarta Sans', 'Outfit', system-ui, -apple-system, BlinkMacSystemFont, sans-serif`; Monospace `--fm: 'JetBrains Mono', monospace`; LED Marquee Ticker uses `'VT323', 'Courier New', monospace`.
- **Role Colors:** Master Admin avatar gradient `#dc2626 -> #991b1b` (`role-chip-master`); Fleet Admin `#0284c7 -> #0369a1` (`role-chip-admin`); Staff `#16a34a -> #15803d` (`role-chip-staff`).
- **WhatsApp Formatting:** Reports use emojis (`🚢`, `⚓`, `🛢️`, `🚨`, `📋`, `✅`, `🔴`, `🟠`, `🟡`) and WhatsApp `*bold*` syntax.

### Non-Negotiable Rules (Do NOT Break or Remove)
1. **Never Hardcode User Profile Identity in Static HTML:** `#hdr-user-name`, `#hdr-user-av`, `#hdr-user-role`, `#sb-name`, `#sb-av`, `#sb-role-chip` must stay neutral (`—`), and `#master-settings-btn` must stay `style="display:none;..."` until `updateRoleVisibility()` inspects `CU`.
2. **Preserve `_cloudHydrated` & Account Exclusions in `saveToFirebase()`:** Never remove the `_cloudHydrated` guard (`L9906`) or allow `saveToFirebase()` to overwrite `accounts`/`users`/`dynamicAdmins` from unprivileged clients (`L9918`), and never call `doLogout()` from `loadFromFirebase()` unless `_cloudHydrated` is true and `allActiveAccs.length > 0`.
3. **Preserve `accounts`, `users`, `dynamicAdmins` in `loadFromFirebase()` `arrayCollections` (`L9970`):** Firebase RTDB sometimes returns arrays as sparse index-keyed objects; `safeArrayExtract()` is required.
4. **Always Call `saveDB()` + `audit()` on Data Mutations:** Every CRUD save/delete must persist locally & to Firebase (`saveDB()` + `syncCollectionToCloud(col)` for deletions) and record an audit trail entry.
5. **Preserve Master Root Credentials & Admin Authority:** Never remove `MASTER` (`FARAZ`) override logic or allow `staff` role users access to `godpanel`, `companies`, `users`, `seclog`, `financials`, `backup`, or unrestricted hard deletions (`requestStaffDeletion()` handles staff delete requests).
6. **Never Deploy Without Syntax Validation:** Always run `npm run verify` AND `node --check` on every `<script>` block in `public/index.html` and `public/desktop.html` before `git push` and `npx -y firebase-tools@latest deploy --only hosting`. A single JS syntax error inside the 1.5MB main `<script>` block freezes the entire application on boot.

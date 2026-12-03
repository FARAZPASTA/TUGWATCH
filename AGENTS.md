# 🚢 TugWatch Fleet OS — Autonomous AI Agent Guidelines & Architecture Manual

> **Repository:** [FARAZPASTA/TUGWATCH](https://github.com/FARAZPASTA/TUGWATCH)  
> **Production Live URL:** [https://tugwatch.saarvin.in](https://tugwatch.saarvin.in)  
> **Backup Cloud URL:** [https://tugwatch.web.app](https://tugwatch.web.app)  
> **Firebase RTDB:** `https://tugwatch-default-rtdb.firebaseio.com/tugwatch`  
> **Target Fleet:** SAARVIN MARINE FLEET OPERATIONS  

---

## 📌 1. Purpose & Agent Mission

This document defines the architecture, data structures, real-time synchronization protocols, security standards, and coding conventions for all autonomous AI agents (Google Antigravity, OpenAI Codex, Claude, Cursor, Aider, GitHub Copilot) working on the **TugWatch** codebase.

Every agent operating on this repository **MUST** read, understand, and strictly follow the directives in this file before proposing or applying any modifications.

---

## 🏗️ 2. Core Architecture Overview

TugWatch is an enterprise-grade, real-time Maritime Fleet Operations Operating System (OS). It is architected as a high-performance, responsive Single-Page Application (SPA) designed to work seamlessly both on high-speed shore connections and low-bandwidth/offline vessel connections.

```mermaid
graph TD
    A[Browser Client UI] -->|User Actions & Edits| B[Local State DB]
    B -->|Offline-First Cache| C[LocalStorage: tw_db_v8]
    B -->|saveDB / pushAllLocalDataToCloud| D[Firebase Realtime Database]
    D -->|Granular .on value Listeners| E[Remote Fleet PCs & Mobile Devices]
    E -->|Key-based Merge| F[Remote Local State DB]
    D -->|Frozen Snapshots| G[Cloud Disaster Recovery Points]
    A -->|1-Click WhatsApp API| H[WhatsApp Web / Mobile App]
```

### Key Technical Specs:
- **Primary Source File:** `public/index.html` (Unified SPA containing HTML markup, CSS styling, and vanilla JavaScript engine).
- **Cloud Backend:** Google Firebase Realtime Database + Firebase Hosting.
- **State Management:** In-memory reactive `DB` object synchronized bidirectional with Firebase RTDB and cached in `localStorage` under `tw_db_v8`.
- **Offline Resilience:** Reads from LocalStorage on initial boot; connects to Firebase and merges remote deltas seamlessly once network is available.

---

## 🛡️ 3. Critical Rules for AI Agents (Non-Negotiable)

When writing code or modifying TugWatch, all AI agents must enforce the following rules:

### Rule 1: Cloud Sync goes ONLY through the TWSync engine (v9.0+)
- All cloud writes go through `TWSync` (defined just above `initFirebase()` in `public/index.html`). It sends only the records this device changed or deleted, merged into the latest cloud copy inside a Firebase transaction.
- ❌ **NEVER** write whole collections to Firebase (`ref('tugwatch/<col>').set(...)`, `ref('tugwatch').update(DB)`, REST `PUT .../tugwatch/<col>.json`). This is what caused data loss before v9.0: one stale PC overwrote everyone else's work.
- ❌ **NEVER** assign cloud data straight into `DB` in listeners. Use `TWSync.applyIncoming(col, value)`, which keeps pending local/offline edits.
- ✅ After changing `DB`, call `saveDB()` (debounced, record-level, safe). For urgent account changes use `TWSync.syncNow(['accounts','users','dynamicAdmins'])`.
- ✅ Restores/clears that intentionally remove many records must call `TWSync.allowMassChange()` first; otherwise deletions of more than 50% of a collection are blocked as a data-protection measure.
- ✅ Disaster-recovery snapshots live at `/tugwatch_backups` and `/tugwatch_backups_meta`, **never** inside `/tugwatch` (old snapshots nested inside each other and bloated every load).
- ✅ Run `npm run test:sync` after touching sync code — it simulates several PCs/phones (incl. offline) and must print `ALL PASSED`.


### Rule 1b: Code layout (v9.0+) — index.html is split
- `public/index.html` = page markup only. Styles: `public/css/tugwatch.css`. App code: `public/js/NN-NN-*.js`, loaded **in filename order** by `<script src>` tags.
- Files run one after another, so a function used at load time must be defined in the same or an EARLIER file. Do not move code between files or reorder the `<script>` tags without checking this.
- `public/desktop.html` must stay an exact copy of `public/index.html` (`npm run deploy:safe` copies it).
- New JS files must also be added to the `PRECACHE` list in `public/sw.js` (offline mode).

### Rule 1c: Security (v9.0+)
- Logins use Firebase Authentication via `TWAuth`. **Never** store, display, log or hard-code passwords. No password fields in `DB.accounts / users / dynamicAdmins`, in `CU`, or in session storage.
- Database access is controlled by `tugwatch_roles/<uid>` + `database.rules.secure.json`. Never weaken these rules.
- Admin password resets: put the new password in the account record; `TWAuth.reconcile()` converts it to a secure login within seconds and wipes it.

### Rule 1d: Files (v9.0+)
- Attachments go to Firebase Storage (`uploadAttachment()` / `TWFiles`). Records hold a link `https://firebasestorage...#.<ext>`.
- Never delete files from Storage in app code — backups, restore points and undo depend on them.
- To read a file's bytes use `twFileBytes(src)` (works for links and old inline files).

### Rule 2: Master Administrator Supremacy
- The Master Admin account (`FARAZ`) has absolute, irrevocable override permissions.
- Dynamic Admins and Staff Users are stored in `DB.dynamicAdmins`, `DB.accounts`, and `DB.users`.
- Role-based visibility and page locks must strictly check `CU.role` and `CU.perms`.

### Rule 3: 100% Valid JavaScript Syntax
- Before committing or deploying any update to `public/index.html`, run syntax validation using Node.js:
  ```bash
  python3 -c "import re, subprocess; [subprocess.run(['node', '--check', f]) for ...]"
  ```
- No broken string interpolations, missing braces, or undeclared variables in the global namespace.

### Rule 4: Audit Trail Integrity
- Every critical mutation (creating/editing/deleting vessels, crew, certificates, bunker entries, accounts) **MUST** log an entry via `audit(actionDescription, color)`.
- Audits are persisted to `DB.log` and `DB.activityLog` and synced to `tugwatch/activityLog`.

---

## 📦 4. 48-Module Operational Catalog

TugWatch manages 48 granular maritime operational modules grouped across 6 functional divisions:

| # | Division | Modules Included |
|---|---|---|
| **1** | **Fleet & Technical** | Vessels Directory, Vessel Particulars, Deck & Engine Drawings, Mandatory Documents, Deficiencies Tracker, Maintenance Schedule, Dry Dock Planner, Hull & Machinery Surveys |
| **2** | **Navigation & Port Logs** | Voyage Log, Daily Operations Report (DOR), VTMS Stations Directory, Port Clearances, Port Agent Directory, Anchorage Roster, Weather & Lunar Tide Engine |
| **3** | **Engine & Fuel Management** | HSD Fuel Logs, Daily Bunker Consumption, Bunker Sounding Ledger, Engine Running Hours, Lube Oil Inventory, Oil Record Book (ORB Part I) |
| **4** | **Crew & Compliance** | Crew Roster, Sign-On/Sign-Off Register, STCW Certificates & CDC, Crew Wages & Salary Matrix, Medical & KYC Records, Safety Checklists & Drills |
| **5** | **Procurement & Finance** | Material Stock Register, Requisitions & Indents, Purchase Orders (PO), Quotation Comparison Matrix, Vendor Ledger, Invoicing & Billing, Expense Tracking |
| **6** | **Governance & Disaster Recovery** | Master Control Panel, Team User Directory, KYC Dossiers, 1-Click WhatsApp Fleet Briefing, 1-Click Cloud Backup & Disaster Recovery, Live LED Marine Ticker |

---

## ⚡ 5. Key Core Functions & Developer API

### Database & State Layer:
- `saveDB()`: Serializes `DB` to LocalStorage and pushes delta collections to Firebase Realtime Database.
- `loadDB()`: Loads initial state from LocalStorage with fallback defaults.
- `sanitizeDB()`: Ensures all 44+ collections exist as arrays to prevent `undefined` iteration errors.
- `uid()`: Generates unique, collision-resistant string IDs.
- `meta(obj)`: Attaches creation metadata (`_by`, `_at`, `_id`) to new records.

### Navigation & Routing:
- `go(pageId)`: Switches active view container (`.page#p-[pageId]`), executes corresponding hook in `PAGE_HOOKS`, updates breadcrumbs, and scrolls to top.
- `updateRoleVisibility()`: Evaluates `CU` permissions and hides/shows restricted sidebar items and action buttons.

### Automated WhatsApp Dispatch Engine:
- `generateWhatsAppFleetBriefingText()`: Compiles active vessel positions, fuel ROB, master on duty, and expiring certs into formatted WhatsApp Markdown.
- `openWhatsAppFleetBriefingModal()`: Renders interactive modal with live preview, contact picker, and direct `https://api.whatsapp.com/send` dispatcher.
- `sendWhatsAppExpiryBroadcast()`: Aggregates expired (🔴), critical ≤7d (🟠), and upcoming ≤30d (🟡) statutory certificates into a compliance alert broadcast.
- `sendSingleCertWhatsAppAlert(certId)`: Generates targeted renewal notice for a specific certificate for instant surveyor/master dispatch.

### Cloud Backup & Disaster Recovery:
- `downloadCompleteDatabaseBackup()`: Exports timestamped `.json` master backup file and pushes a frozen snapshot to Firebase at `tugwatch/backups/snapshot_[timestamp]`.
- `pushCloudBackupSnapshot()`: Pushes a point-in-time recovery point to Firebase cloud.
- `openDisasterRecoveryModal()`: Opens restoration center with backup file schema validation before execution.
- `executeDatabaseRestore(fileName)`: Restores system state from validated backup and propagates to cloud.

---

## 🚀 6. Git & Deployment Workflow

### Repository Structure:
```text
deploy_tugwatch/
├── AGENTS.md               # Autonomous Agent Guidelines (this file)
├── GEMINI.md               # Gemini Workspace Context
├── firebase.json           # Firebase Hosting & RTDB rules configuration
├── database.rules.json     # Firebase Realtime Database security rules
├── public/
│   ├── index.html          # Unified TugWatch Operating System (Core Engine)
│   └── 404.html            # Error fallback page
```

### Standard Deployment Procedure:
1. **Apply Changes**: Edit `public/index.html` cleanly without corrupting existing script blocks.
2. **Validate Syntax**: Ensure zero errors with Node.js parser (`node --check`).
3. **Commit & Push to GitHub**:
   ```bash
   git add .
   git commit -m "Descriptive commit message"
   git push origin master
   ```
4. **Deploy to Firebase Hosting**:
   ```bash
   npx -y firebase-tools@latest deploy --only hosting
   ```
5. **Verify Live Deployment**: Open [https://tugwatch.saarvin.in](https://tugwatch.saarvin.in) and test active functionality.

---

## 🤝 7. Pair Programming & Agent Collaboration Protocol

- Always provide concise, clear explanations of changes.
- Always include clickable links to modified files and symbols.
- Maintain high security standards: never expose private passwords or cloud API secret keys in plain text.
- When creating automated reports, ensure WhatsApp Markdown formatting uses standard emojis (`🚢`, `⚓`, `🛢️`, `🚨`, `📋`, `✅`, `🔴`, `🟠`, `🟡`) and bold text (`*text*`).

---
*Maintained by the TugWatch Core Engineering Team & Google Antigravity.*

# Traditional Latin Mass (1962 Missal) Sunday Bulletin Generator

An elegant, production-grade liturgical bulletin generator engineered for the **Singapore Extraordinary Form Community** at the **Church of St. Joseph (Victoria Street)**.

The application automatically calculates liturgical days according to the **1962 Roman Missal** (including Singapore archdiocesan feasts and post-Epiphany/post-Pentecost Sunday titling), renders authentic EB Garamond sacred typography with traditional rubric styling, supports live in-place editing with automatic draft saving, and exports high-resolution PDFs in two formats:
1. **Download E-bulletin**: 4 sequential A5 pages optimized for mobile/tablet reading and online distribution.
2. **Download Booklet**: 2-sheet A4 landscape folded booklet imposition:
   - **Sheet 1 (Outer Spread)**: Page 4 (Back Cover) | Page 1 (Front Cover)
   - **Sheet 2 (Inner Spread)**: Page 2 (Inside Left) | Page 3 (Inside Right)
   - Ready for double-sided short-edge printing and folding into a 4-page A5 booklet.

---

## Table of Contents
1. [Project Architecture](#1-project-architecture)
2. [How to Change Announcements](#2-how-to-change-announcements)
   - [Method A: Temporary / Per-Sunday Edits in the UI](#method-a-temporary--per-sunday-edits-in-the-ui)
   - [Method B: Permanent Defaults in `announcements.txt`](#method-b-permanent-defaults-in-announcementstxt)
3. [How to Change Links & Contact Details](#3-how-to-change-links--contact-details)
   - [Method A: In the User Interface](#method-a-in-the-user-interface)
   - [Method B: Permanent Defaults in `generalInfo.ts`](#method-b-permanent-defaults-in-generalinfots)
4. [Draft Auto-Save & Direct Preview Editing](#4-draft-auto-save--direct-preview-editing)
5. [How to Change or Customize the QR Code](#5-how-to-change-or-customize-the-qr-code)
6. [How to Customize Liturgical Propers & Meditations](#6-how-to-customize-liturgical-propers--meditations)
7. [PDF Exports & Booklet Imposition](#7-pdf-exports--booklet-imposition)
8. [Development, Testing & Build Commands](#8-development-testing--build-commands)

---

## 1. Project Architecture

- `src/App.tsx`: Top-level state, ~500 ms `localStorage` draft auto-save/restore, `"Reset form to liturgical defaults"`, independent split-view pane scrolling (`lg+`), theme coordination, and PDF export orchestration.
- `src/components/HeaderBar.tsx`: Sticky header with view switcher (`Split View`, `PDF Preview`, `Form Controls`), dark/light theme toggle (dark by default, keeping the A5 preview unchanged), zoom controls, and PDF export triggers.
- `src/components/BulletinForm.tsx` & `src/components/form/`:
  - `LiturgyTab.tsx`: Sunday date picker, week stepping, upcoming Sunday shortcut, Sunday title/class/commemorations, and Mon–Next Sun table.
  - `MassTab.tsx`: Campion Missal pages for Propers, Order of Mass, Kyriale, and Credo.
  - `AnnouncementsTab.tsx`: Add/edit/remove Page 2 notices with live rendered-height fit check (`"Fits"` / `"Too long by about X%"`).
  - `MeditationTab.tsx`: Part 1 (Page 3) & Part 2 (Page 4) *Divine Intimacy* meditation selector and editor.
  - `InfoTab.tsx`: Venue, timings, priests, LinkTree URL, and email editor.
- `src/components/BulletinPreview.tsx` & `src/components/preview/`:
  - `Page1Cover.tsx`: Cover banner, General Information box, Sunday box + Campion Missal Pages card, and Calendar of the Week.
  - `Page2Announcements.tsx`: Social icons, Priests line, editable Announcements list, dynamic LinkTree QR code, and Mass intentions footer.
  - `Page3Meditation.tsx` & `Page4Meditation.tsx`: Auto-fitting Part I and Part II meditation spreads.
  - `FloatingToolbar.tsx`: Context-aware formatting toolbar (`Bold`, `Italic`, `Underline`, alignment, font family/size, color swatches).
  - `previewShared.tsx`: Shared `FONT_GARAMOND`, `formatTextWithHandles`, `EditableText`, `EditableAnnouncementBody`, and `AutoFitMeditation`.
- `src/data/`:
  - `announcements.txt`: Plain-text default Page 2 announcements.
  - `generalInfo.ts`: Well-commented default venue, timings, priests, LinkTree URL, and email (`DEFAULT_GENERAL_INFO`).
  - `missalPropers.ts`, `meditationsData.ts`, `romanSanctoral1962.ts`, `singaporeFeasts.ts`: 1962 liturgical reference datasets.
- `src/utils/`:
  - `liturgicalCalendar.ts` & `liturgicalCalendar.test.ts`: 1962 liturgical calculation engine and Vitest unit tests.
  - `draftStorage.ts` & `draftStorage.test.ts`: Safe `try/catch` `localStorage` draft persistence.
  - `themeStorage.ts` & `themeStorage.test.ts`: Safe `try/catch` `localStorage` theme persistence (defaults to `'dark'`).
  - `page2Fit.ts`: Actual Page 2 rendered-height vs. available-space overflow measurement (with character/item heuristic fallback when preview is hidden).
  - `pdfExport.ts`: `html-to-image` + `jspdf` A5 E-bulletin and A4 Landscape Booklet exporter.

---

## 2. How to Change Announcements

Announcements appear on **Page 2** of the bulletin (inside left spread).

### Method A: Temporary / Per-Sunday Edits in the UI

You can edit announcements on-the-fly for any specific Sunday without touching code:

1. **Via the Left Sidebar Form:**
   - Click the **"Announcements"** tab (megaphone icon) in the control panel.
   - Edit the **Headline / Title** or **Body Content** of any existing announcement card.
   - Watch the live **Page 2 fit badge** next to "Page 2 Announcements" — it measures the actual rendered height of the announcements container on Page 2 against its available vertical space and reports **`✓ Fits`** or **`⚠️ Too long by about X%`** as you type or adjust formatting.
   - Click **"Add Announcement"** to append a new custom parish notice, or the trash icon on any card to remove it.
   - Click **"Restore Standard"** to reload defaults from `src/data/announcements.txt`.

2. **Via Direct In-Place Click-to-Edit on the Preview Canvas:**
   - Click directly on any announcement headline or body paragraph on Page 2 in the live preview.
   - Type or paste new text directly — changes are automatically written back into application state and saved to your browser draft.
   - Highlight text or place your caret inside an editable element to reveal the floating formatting toolbar.

> **Automatic Link & Handle Detection:**  
> The bulletin parser automatically scans announcement text and renders:
> - Telegram handles like `@zackteo` or `@timrichardtan` as active links to `https://t.me/<username>`.
> - Email addresses like `SingaporeEFministries@gmail.com` as clickable `mailto:` links.
> - Web addresses (`https://...` or `www...`) as active clickable hyperlinks.

---

### Method B: Permanent Defaults in `announcements.txt`

Default announcements are stored in a plain-text file so they can be edited without touching TypeScript code:

1. Open `src/data/announcements.txt`.
2. Follow the simple text format:
   - Lines starting with `## ` define an announcement **title** (e.g., `## Weekly Post-Mass fellowship (Around 4pm)`).
   - Every line below it (until the next `## `) becomes the announcement **body**.
   - Lines starting with `#` are ignored comments.
   - Page 2 typically fits around **4 announcements / ~800 characters** in total (verified live by the Page 2 height indicator in the UI).
3. Save the file (`liturgicalCalendar.ts` imports it via `?raw` and parses it into `DEFAULT_ANNOUNCEMENTS`). Restart the dev server or push to GitHub to redeploy.

---

## 3. How to Change Links & Contact Details

### Method A: In the User Interface

1. Open the left sidebar and click on the **"General Info"** tab (`Church` icon).
2. You can edit:
   - **LinkTree URL (auto-updates QR Code & Links)**: e.g. `https://linktr.ee/efmasscommunitysingapore`
   - **Community Email**: e.g. `SingaporeEFministries@gmail.com`
   - **Venue Name**, **Street Address**, **Mass Timing**, **Rosary Timing**, **Confessions Timing**, and **Priests**.

When you update the **LinkTree URL** in this field, the QR code on Page 2 and in the exported PDF **immediately regenerates** to encode your new URL.

---

### Method B: Permanent Defaults in `generalInfo.ts`

1. **Default Community Info & LinkTree URL:**
   - Open `src/data/generalInfo.ts` and edit `DEFAULT_GENERAL_INFO` (commented field-by-field at the top of the file):
   ```typescript
   export const DEFAULT_GENERAL_INFO: GeneralInfo = {
     venueName: 'Church of St. Joseph',
     venueStreet: 'Victoria Street',
     massTiming: '2:00 pm',
     rosaryTiming: '1:30 pm',
     confessionsTiming: '1:30 pm',
     priests: 'Father Augustine Tay, Father Ferdinand Purnomo, O.C.D.',
     footerNotice: 'All are welcome to write their Mass intentions at the Welcome Desk.',
     linkTreeUrl: 'https://linktr.ee/efmasscommunitysingapore',
     email: 'SingaporeEFministries@gmail.com',
   };
   ```

2. **Social Media Icons Bar (Page 2 Header):**
   - File: `src/components/SocialIcons.tsx`
   - Controls the round black social media buttons (**Telegram**, **Facebook**, **Email**, **WhatsApp**, **Instagram**). Update any `href` attribute to point to your specific account.

3. **Page 2 Footer Links:**
   - File: `src/components/preview/Page2Announcements.tsx`
   - The left block and center QR code link to `generalInfo.linkTreeUrl`; the right block links to `https://t.me/singaporeefcommunity`.

---

## 4. Draft Auto-Save & Direct Preview Editing

- **Automatic Draft Saving:** Any changes made in the form or directly on the preview pages are automatically saved to browser `localStorage` (debounced ~500 ms) together with the Sunday date they belong to. On reload, the app always defaults to the upcoming Sunday and auto-restores the draft only when it matches that upcoming Sunday; if a saved draft exists for an older/different Sunday, it starts fresh for the upcoming Sunday and shows a small dismissible notice (`"A saved draft for <date> exists. Load it?"`) with a button to load it. A **`Draft saved`** indicator appears in the top status bar.
- **Resetting to Defaults:** Click **"Reset form to liturgical defaults"** in the top status bar to clear the saved draft and regenerate the current Sunday's bulletin from `announcements.txt`, `generalInfo.ts`, and the 1962 liturgical calendar.
- **Floating Formatting Toolbar Behaviour:**
  - Appears **only** when your text selection or caret is inside an editable field within the bulletin pages.
  - Dismisses immediately when you click blank page space, non-editable elements, outside the bulletin pages, press **`Escape`**, scroll the edited target out of view, or switch view modes (`Split View` / `PDF Preview` / `Form Controls`).
  - Clicking toolbar buttons (**Font**, **A-/A+**, **Bold**, **Italic**, **Underline**, **Alignment**, **Color Swatches**) preserves your active text selection and applies formatting directly. Never appears in exported PDFs.
- **State Sync:** Edits typed directly in the preview (`contentEditable` fields across Pages 1–4) are synced back into application state on input/blur so they survive view switches, re-renders, and draft saves.

---

## 5. How to Change or Customize the QR Code

### How the QR Code Works
The application uses the `qrcode` library to generate a crisp base64 PNG data URL on the fly from `bulletin.generalInfo.linkTreeUrl`. Because it renders locally in the browser, it updates immediately and exports cleanly into PDFs without CORS issues.

### Changing the Encoded Destination URL
- **In UI**: Go to the **General Info** tab and update **LinkTree URL**.
- **In Code**: Update `linkTreeUrl` in `DEFAULT_GENERAL_INFO` inside `src/data/generalInfo.ts`.

### Replacing the Static Fallback Asset
A static fallback image is stored at `public/assets/qr-linktree.png`.
*(Unused/duplicate assets — `altar-bg.jpg`, `banner-4k.orig.png`, `banner-opt.jpg`, `crest-highres.orig.png`, `crest-opt.png`, `crest.jpg`, `qr-linktree.jpg`, and `public/assets/aistudio/` — were removed so `public/assets/` contains only `banner-4k.png`, `crest-highres.png`, and `qr-linktree.png`.)*

If you ever wish to regenerate the static fallback file via the terminal, run:
```bash
node -e "const QRCode = require('qrcode'); QRCode.toFile('public/assets/qr-linktree.png', 'https://linktr.ee/efmasscommunitysingapore', { width: 512, margin: 1, color: { dark: '#000000', light: '#ffffff' } }, (err) => { if (err) console.error(err); else console.log('Generated successfully'); });"
```

---

## 6. How to Customize Liturgical Propers & Meditations

- **Missal Propers and Kyriale / Credo Reference Data:** `src/data/missalPropers.ts`
- **Weekly *Divine Intimacy* Meditations:** `src/data/meditationsData.ts` (Pages 3 and 4 automatically scale font size via `AutoFitMeditation` so long texts never overflow the A5 boundary)
- **Feasts Specific to Singapore:** `src/data/singaporeFeasts.ts` (Configures Singapore archdiocesan feasts such as Cathedral Dedication on Feb 14, St. Thérèse on Oct 3, and St. Francis Xavier on Dec 3)

---

## 7. PDF Exports & Booklet Imposition

The header bar provides two one-click export actions powered by `html-to-image` + `jspdf`:

### 1. "Download E-bulletin"
- Produces a 4-page single-page sequence A5 PDF with clickable link annotations (`mailto:`, Telegram handles, URLs, social icons, QR code).
- Output filename format: `YYYY-MM-DD (D MMMM YYYY).pdf` (e.g., `2026-10-18 (18 October 2026).pdf`).

### 2. "Download Booklet"
- Arranged in 2-sheet A4 landscape folded booklet format:
  - **Sheet 1**: Left = Page 4 (Meditation Part II) | Right = Page 1 (Front Cover)
  - **Sheet 2**: Left = Page 2 (Announcements) | Right = Page 3 (Meditation Part I)
- Output filename format: `YYYY-MM-DD (D MMMM YYYY) Booklet.pdf`.
- **Printing instructions**:
  1. Print double-sided ("Flip on short edge" / "Short-edge binding").
  2. Fold the printed sheets down the middle along the vertical center line.

---

## 8. Development, Testing & Build Commands

```bash
# Start local development server on port 3000
bun run dev        # or: npm run dev

# Type-check TypeScript codebase without emitting JS
bun run lint       # or: npm run lint

# Run Vitest liturgical calendar unit tests
bun run test       # or: npm test

# Compile production-ready bundle into /dist
bun run build      # or: npm run build
```

GitHub Actions (`.github/workflows/deploy.yml`) runs `bun run lint` and `bun run test` before `bun run build` on deployment.

---

*Ad majorem Dei gloriam.*

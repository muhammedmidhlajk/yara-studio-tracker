# YARA OFFICIAL — Studio Tracker

An installable, role-based studio tracking PWA.

The current version includes a four-state workflow (Not Started, Ongoing, Hold, and Done), automatic work-event timestamps, complete Excel/PDF reporting, and an all-black-and-white interface.

Excel exports include Summary, By Brand, By Designer Month, Designers Full Info, Tasks This Month, All Tasks Detailed, Status History, Daily Updates, and Work Dues sheets. Export PDF downloads a complete multi-page PDF containing the same detailed report sections without relying on the browser print dialog.

The PDF uses landscape table layouts with aligned column headers, wrapped cells, section separators, and page numbering for easier review.

Admin Settings includes black/white theme selection, studio naming, default designer credentials, recovery-code management, and YARA OFFICIAL password changes. The login page provides recovery-code-based password reset.

Reports export directly to a professional landscape PDF with Helvetica typography, bordered tables, shaded headers, wrapped cells, repeated table headers, and page numbering. Excel export is intentionally removed.

## Demo access

- Admin portal: `admin` / `yara2026`
- Designer portal: `aisha` / `designer123`
- Other demo designer IDs: `leo`, `priya`, and `marcus` (same password)

## Run locally

1. Run `npm install`.
2. Run `npm start`.
3. Open `http://localhost:4173`.

The app stores data on the current device when Supabase is not configured. The header banner always shows the active storage mode.

## Install as an app

Open the site in Chrome or Edge, then use the browser's **Install app** option. The included service worker and web manifest enable standalone installation and offline loading.

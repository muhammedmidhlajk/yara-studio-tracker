# YARA OFFICIAL — Studio Tracker

An installable, role-based studio tracking PWA connected to Supabase cloud storage.

## Cloud features

- Supabase Authentication for administrator and designer sign-in.
- Shared cloud data for brands, deliverables, tasks, daily updates, status history, and studio settings.
- Row-level security keeps designers limited to their own assigned work.
- Automatic profiles for newly invited designer accounts.
- Near-live updates across open devices.
- Secure password recovery from the sign-in page.

## Workflow and reports

The tracker includes Not Started, Ongoing, Hold, and Done states, work-event timestamps, overdue tracking, and a detailed landscape PDF report with clear tables and page numbering.

## Sign in

Use the administrator email invited through Supabase. Use **Forgot password?** on the sign-in page to set or reset the password.

To add a designer securely, invite the designer in **Supabase → Authentication → Users**. Their profile will appear automatically after account creation.

## Run locally

Serve the `dist` folder with any static web server, then open the local URL in a browser.

## Install as an app

Open the published site in Chrome or Edge, then use the browser's **Install app** option.

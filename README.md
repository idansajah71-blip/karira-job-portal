# Karira — Job Portal

A modern job portal for the Indonesian market: a public recruitment site plus an
"Employer studio" admin panel. Fully client-side demo — all data lives in
`localStorage`, no backend required.

## Features

**Accounts & roles**
- Sign in / create account (`/signin`, `/signup`) — passwords are salted SHA-256 hashes
- Roles: **member** (profile + portfolio + apply), **HRD** (jobs & applications),
  **admin** (everything, incl. People & access)
- Seeded core admin `admin@karira.id` / `admin123` — its role can never be changed
  and the account can never be deleted
- `/admin/*` is guarded: guests are sent to sign in, members see a friendly
  "no access" page; HRD only sees Dashboard / Jobs / Applications

**Profile & portfolio**
- `/profile`: edit name, headline, bio, location, phone, website, skills, avatar;
  change password (requires the current one); add / edit / remove portfolio projects
- Public profile + portfolio at `/u/:id` (email and phone stay private)

**Loading polish**
- First-paint boot splash (inline HTML/CSS, shown while the JS bundle loads)
- Thin top progress bar on route changes, shimmer placeholders while images decode,
  spinner state on image uploads — all respect `prefers-reduced-motion`

**Public site**
- Job listings with keyword search, category/location/type/mode/experience facets, sorting, pagination, and removable filter chips
- Job detail pages with an apply wizard (multi-step, validates custom application fields, resume file rules, review before submit)
- Company directory + company pages, Career Journal (articles), saved jobs (open / unavailable sections)
- Customizable appearance (brand, colors, hero copy, announcement bar) and header navigation

**Employer studio (`/admin`)**
- Dashboard, jobs CRUD + publish / archive / duplicate with slug & validation rules
- People & access (`/admin/users`): promote members to HRD/admin, reset passwords,
  delete accounts — the core admin row stays locked
- Companies (logo + optional banner photo — empty falls back to the generated color banner),
  articles (Write/Preview editor, publish workflow) — all support **image uploads**
  (auto-compressed to keep localStorage small) for company logos, banners, article covers, and the brand logo
- Application pipeline (status, detail modal, job filter)
- Custom application form builder (types, required, reorder, hide, reset to defaults)
- Appearance & navigation editors with live preview (brand logo upload, colors, hero copy)
- Data & backup: JSON export/download/copy, validated import with preview + confirm, restore demo, delete all

## Tech stack

- React 19 + TypeScript + Vite
- React Router 7 · Zustand (persisted store) · Tailwind CSS 4
- lucide-react icons · `@fontsource` Inter + Plus Jakarta Sans

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run preview    # production build served at http://localhost:4173
npm run build      # type-check + build to dist/
```

Demo admin: `admin@karira.id` / `admin123` (sign in from the header).

## Data & persistence

- Storage key: `karira-job-portal-db-v1` (envelope `{ app, schemaVersion, exportedAt, data }`)
- First visit seeds demo content (16 jobs, 8 companies, 6 articles, 10 form fields, 5 applications)
- Corrupt or partially broken stored data is salvaged record-by-record; invalid records are dropped, links are de-duplicated, navigation is capped at 8 items
- Use **Data & backup** in the admin to export or re-import a workspace as JSON
- Optional **cloud database**: the bundled PHP API (`api.php`) stores the whole
  workspace — photos included — as one JSON document in a SQL table
  (`karira_workspace`). Sync manually via **Save to cloud / Load from cloud**
  in the admin. See [DEPLOY.md](DEPLOY.md).

## Deployment

Static build + PHP API, ready for shared hosting (InfinityFree, free
`*.page.gd` domain): see the full Indonesian walkthrough in
[DEPLOY.md](DEPLOY.md) — upload the contents of `dist/`, fill in
`config.php`, done.

## Limitations

- Demo only: accounts are client-side (session in `localStorage`, no server-side sessions), applications are simulated and only the resume file *name* is stored
- Cloud sync is a manual one-document backup — not a multi-user backend

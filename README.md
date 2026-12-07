# SOLVARK — Agency Portfolio & Client Access Platform

Production-ready digital agency portfolio platform built with Next.js App Router, React 19, TypeScript, and SQLite (`node:sqlite`).

## Capabilities

- **Public Portfolio & Case Studies:** Dark-navy editorial showcase (`#106EBE` primary, `#0FFCBE` mint accent), URL-synced category filters & search, interactive keyboard lightbox, dynamic `/portfolio/[slug]` routes, `sitemap.xml`, and `robots.txt`.
- **Client Permission Isolation:** Role-based access control (`ADMIN`, `EDITOR`, `CLIENT`), `/client` portal login, passcode-protected `/access/[token]` scoped invite links, and cookie-authenticated media delivery via `/api/media/[id]` outside `public/`.
- **Admin CMS:** Project lifecycle publishing (`DRAFT`, `PUBLISHED`, `ARCHIVED`), `PUBLIC` / `CLIENT_RESTRICTED` visibility toggles, category ordering, client grant management + revocation, and project brief inquiries.

## Local Setup

Requires **Node.js 22+** (uses built-in `node:sqlite`).

```bash
npm install
npm run db:seed
npm run dev
```

For a production build:

```bash
npm run build
npm start
```

Open http://localhost:3000.

## Environment Variables

Copy `.env.example` to `.env.local` and replace `SOLVARK_SESSION_SECRET` with a 64-character random hex secret for production deployments. Seed admin credentials can be overridden with `SOLVARK_ADMIN_EMAIL` and `SOLVARK_ADMIN_PASSWORD` when seeding an empty database.

## Verification Scripts

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

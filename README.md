# Hashnode — Developer Blogging & Technical Publishing Platform

Full-stack MERN developer blogging platform built with MongoDB/Mongoose, Express.js, React, Node.js, JWT authentication, bcryptjs password hashing, Axios, React Router, React Markdown, and Prism syntax highlighting.

## Features

- **Authentication & Security**: User registration and sign-in with `bcryptjs` password hashing, signed JWTs (Authorization Bearer + HttpOnly Secure Partitioned cookies), `GET /api/auth/me` session hydration, server-side ownership checks on edits and deletes, and XSS-safe Markdown rendering.
- **Split-Pane Markdown Editor**: Formatting toolbar (headings, bold, italic, inline code, fenced code blocks, links, lists, blockquotes), live syntax-highlighted preview, auto-calculated reading time, cover image presets, technology tag management, and separate **Save Draft** and **Publish** workflows.
- **Public Feed & Discovery**: Published-only developer feed sorted newest-first, 300ms debounced keyword search, URL-synced tag filtering, dedicated `/tags` directory with post counts, and pagination.
- **Author Profiles & Dashboard**: Protected publishing dashboard separating Published articles and Drafts with quick edit/publish/delete actions, public `/@username` author pages with bio and developer social links, and `/settings` profile management.

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set `MONGO_URI` (optional for local development—falls back to a local file-backed document store when omitted), `JWT_SECRET`, and `CLIENT_URL`.
3. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Tests

Run pure domain helper and full-stack REST API tests:
```bash
npx --yes tsx --test server/utils/postHelpers.test.ts server/app.test.ts
```

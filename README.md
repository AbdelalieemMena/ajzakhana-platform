# Ajzakhana Platform

Arabic-first study and worship productivity platform built with React, Vite, Express, tRPC, Drizzle, and MySQL.

## Project structure

- `client/`: Vite and React application, pages, components, hooks, and browser assets.
- `server/`: Express/tRPC application code and server-side tests.
- `shared/`: Types and constants shared by the client and server.
- `drizzle/`: Database schema and generated migrations.
- `scripts/`: Maintained project utilities. Database checks and cleanup live in `scripts/db/`.
- `docs/`: Audits, release notes, deployment notes, and research.
- `fonts/`: Brand font assets.
- `patches/`: Package manager patches.

## Commands

```text
pnpm dev       Start the development server
pnpm check     Run TypeScript checks
pnpm test      Run the test suite
pnpm build     Build the client and server
pnpm db:push   Generate and apply Drizzle migrations
```

Database commands require `DATABASE_URL`. Runtime secrets belong in the local or hosting environment and must not be committed.

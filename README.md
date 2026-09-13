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

Database commands require `DATABASE_URL` in a local `.env`. Copy `.env.example`, paste a MySQL URL from Railway, PlanetScale, or TiDB Cloud, then run `pnpm db:migrate` and `pnpm db:ping`. Runtime secrets must not be committed. See `docs/operations/MYSQL_DATABASE_SETUP.md`.

# Ajzakhana Platform

Arabic-first study and worship platform for Egyptian university students, built with React, Vite, Express, tRPC, Drizzle, and Postgres on Neon.

What the project is, who it serves and how it makes money: `docs/ABOUT.md`.

## Project structure

- `client/`: Vite and React application, pages, components, hooks, and browser assets.
- `server/`: Express/tRPC application code and server-side tests.
- `shared/`: Types and constants shared by the client and server.
- `drizzle/`: Postgres schema and generated migrations.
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

Database commands require `DATABASE_URL` in a local `.env`. Copy `.env.example`, paste the pooled Postgres URL from the Neon dashboard, then run `pnpm db:migrate` and `pnpm db:ping`. Runtime secrets must not be committed.

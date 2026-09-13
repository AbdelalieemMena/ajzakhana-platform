# Ajzakhana WebDev Staging and Deployment Notes

## Current WebDev-managed environment

The migrated application uses the WebDev-managed OAuth and database environment. The application reads `VITE_APP_ID`, `OAUTH_SERVER_URL`, `VITE_OAUTH_PORTAL_URL`, `JWT_SECRET`, and `DATABASE_URL` through the existing WebDev template configuration. No `.env` file or credential is committed to the project.

The application also includes the WebDev-managed analytics variables `VITE_ANALYTICS_ENDPOINT` and `VITE_ANALYTICS_WEBSITE_ID` in the project environment configuration. Analytics is optional at runtime: if either value is absent in a local build, the Umami script may emit a browser/build warning, but application functionality is not blocked. The published environment should be checked in the WebDev Settings → Secrets panel before enabling analytics reporting.

## OAuth

OAuth is wired through the existing Manus callback at `/api/oauth/callback`. The production callback and portal URLs must be supplied by the WebDev-managed OAuth configuration. Do not replace the session-cookie flow with client-side cookie handling. Protected routes correctly require a session and public routes remain accessible without one.

## Database

The migrated schema contains all 13 application tables, including the user, academic, task, worship, focus, canvas, notification, subject, and study-room entities. The schema was applied to the WebDev database with foreign keys and indexes preserved. Database credentials remain managed by WebDev.

## Scheduling / cron

The application includes the Heartbeat SDK compatibility layer, but no active production cron job was created during migration. A real Heartbeat job must use a callback path beginning with `/api/scheduled/`, authenticate through the SDK, be idempotent, and look up its business record by the platform-provided `taskUid`. The site must be deployed first because the scheduler cannot call a sandbox preview URL. Cron expressions use six UTC fields including seconds.

## Prayer times

The migrated code does not reference a separate prayer-times API secret. Prayer-time behavior is retained in the application data layer and should be validated with production data after deployment. If a future provider is introduced, its key must be added through WebDev Secrets rather than committed to source.

## Release checklist

Before publishing, review the WebDev Secrets panel, confirm the analytics variables if analytics is desired, publish the checkpoint, then create any Heartbeat job against the deployed URL. After publishing, verify OAuth callback completion, database-backed Today/Subjects/Space/Rooms flows, and scheduled callback logs.

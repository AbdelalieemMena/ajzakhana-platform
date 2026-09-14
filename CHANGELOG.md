# Project TODO

- [x] Migrate the complete visual identity from the source index.css, including plum #371931, cream #FFF3E5, Thamaniya Arabic font, RTL rules, and all CSS variables.
- [x] Migrate Home.tsx exactly, including live hero, focus timer, feature cards, ticker/marquee, and footer.
- [x] Migrate Today.tsx exactly, including weekly progress, streak, prayer times, tasks, and worship tracker.
- [x] Migrate Subjects.tsx exactly, including subjects, study items, linked focus sessions, and weekly calendar.
- [x] Migrate Space.tsx exactly, including Canvas, relaxation wheel, empty states, and access controls.
- [x] Migrate Rooms.tsx exactly, including creation, invite joining, leaving, and member roles.
- [x] Migrate DashboardLayout and all five navigation links plus academic profile settings.
- [x] Migrate all 13 database tables, relations, indexes, foreign keys, and migration SQL without schema changes.
- [x] Migrate product.db.ts, routers, validation, reminders, prayer-time integration, and supporting server modules.
- [x] Configure the existing WebDev environment variables and document OAuth, scheduling/cron, analytics, and prayer API requirements.
- [x] Apply the migrated database schema with webdev_execute_sql and verify table integrity.
- [x] Run type checks, unit tests, E2E tests, and production build.
- [x] Verify every route and page in the WebDev preview, including authenticated and unauthenticated states.
- [x] Verify RTL layout, Arabic typography, responsive behavior, and visual identity with screenshots.
- [x] Save a final checkpoint before the user publishes the site.
- [x] Confirm the WebDev-managed OAuth, database, and analytics environment; document that real cron scheduling requires a deployed production URL and that no separate prayer API secret is referenced by the migrated code.
- [x] Add [docs/operations/STAGING_DEPLOYMENT_NOTES.md](docs/operations/STAGING_DEPLOYMENT_NOTES.md) with the OAuth, database, analytics, cron, and prayer-time release requirements.
- [x] Verify the WebDev environment contains the analytics, OAuth, and database variables without exposing their values.
- [x] Verify protected and public routes in the WebDev preview in both unauthenticated and authenticated states, documenting expected redirects and page content.
- [x] Capture and review desktop and mobile/tablet screenshots to confirm RTL layout, Arabic font rendering, responsive behavior, and preserved visual identity.

## New Feature Work

- [x] Add persistent study-session goals and a shared room timer model with ownership and membership authorization.
- [x] Add room UI for creating, starting, pausing, resuming, and completing a shared timer linked to a session goal.
- [x] Add a protected profile page with user statistics, study-session history, and earned achievements.
- [x] Add loading skeletons and clear success/error confirmation messages for login and room join flows.
- [x] Add unit and E2E coverage for timer authorization, goals, profile isolation, loading states, and confirmations.
- [x] Run type checks, tests, production build, responsive screenshots, and save a checkpoint.
- [x] Add and verify an explicit resume path for paused shared room sessions.
- [x] Add unit and E2E tests covering shared timer authorization, session-goal persistence, profile isolation, loading skeletons, and confirmation states.
- [x] Save a new WebDev checkpoint after the current feature changes pass checks and visual review.
- [x] Add real E2E assertions for shared-session authorization across owner, member, and non-member users, plus profile-summary isolation.
- [x] Add render assertions for Rooms/Profile loading skeletons and visible login/join success or error confirmations.

## Realtime, Notifications, and Badge Sharing

- [x] Read and apply the project guidance for realtime, owner notifications, and periodic/background work before implementation.
- [x] Add authorized near-realtime synchronization for shared room timer state across room members via 2-second tRPC polling while the room is open.
- [x] Notify eligible room members when a study session starts and when its goal is completed.
- [x] Add achievement-badge sharing with per-user privacy controls and safe public share tokens.
- [x] Add database, router, and UI tests for near-realtime authorization, notification recipients, share privacy, token isolation, and public badge rendering.
- [x] Run type checks, full tests, production build, responsive verification, and save a checkpoint.

## Marketing, Navigation, and Canvas Polish

- [x] Link the Home hero and primary actions to Today and related product pages with clear return paths.
- [x] Add a persistent polished navigation bar with active states, responsive behavior, and motion.
- [x] Improve the mobile/sidebar navigation styling and open/close animation.
- [x] Add a first-open Arabic marketing welcome modal with the Ajzakhana logo and skip action.
- [x] Improve Canvas visual hierarchy, empty state, card interactions, and action buttons.
- [x] Add render/E2E coverage for welcome dismissal, Home-to-Today navigation, nav/sidebar behavior, and Canvas interactions.
- [x] Run full tests, TypeScript, production build, responsive screenshots, and save a production checkpoint.

## Accessibility Fix

- [x] Add accessible DialogTitle coverage to every DialogContent, including the first-open welcome modal, without changing the visual design.
- [x] Verify no DialogContent accessibility warnings remain, then run tests, TypeScript, production build, and save a checkpoint.

## Dialog, Home Navigation, and Hisn Al-Muslim

- [x] Review and improve DialogDescription copy for every popup according to its action and Arabic RTL context.
- [x] Add a consistent route or home affordance so every app page can return to the main Home page.
- [x] Polish the Day Space page with clearer hierarchy, useful shortcuts, and a richer daily overview.
- [x] Research and integrate a reliable Hisn Al-Muslim API with chapters, Arabic content, loading, error, and empty states.
- [x] Add tests for dialog descriptions, home navigation, Day Space rendering, and Hisn Al-Muslim data states.
- [x] Run full tests, TypeScript, production build, responsive verification, and save a checkpoint.

## Follow-up Verification Before Release

- [x] Review every remaining DialogContent and add context-specific Arabic DialogDescription text where needed.
- [x] Add a visible Home return affordance to every standalone/public page, including achievement sharing.
- [x] Add clearer Day Space shortcuts and section hierarchy beyond the Hisn Al-Muslim section.
- [x] Add render tests for dialog descriptions, Home return navigation, Today enhancements, and Hisn Al-Muslim loading/error/content states.
- [x] Save a fresh checkpoint after the follow-up verification passes.

## Release Readiness and Favicon

- [x] Run a complete server and production-readiness verification across routes, APIs, auth states, and core feature flows.
- [x] Create a compact Ajzakhana favicon inspired by the supplied logo, using the Arabic letter خ and the existing plum/cream palette.
- [x] Store and connect favicon assets through the WebDev asset workflow and update page metadata.
- [x] Verify favicon rendering, RTL responsive UI, console errors, tests, TypeScript, and production build.
- [x] Save a new checkpoint with the release-ready version.

## Production Bundle Follow-up

- [x] Rebuild the production assets explicitly after the favicon changes so the published HTML references the current frontend bundle.
- [x] Republish the rebuilt bundle and verify the live domain mounts the app, serves the new favicon, and has no runtime errors.

## Production Runtime Fix

- [x] Remove the circular React/vendor chunk dependency that prevents React from initializing in production.
- [x] Rebuild and retest local production plus the live domain, including favicon and core routes.

## Public Git Repository

- [x] Defer public Git repository publishing at the user's request; no source was uploaded.
- [x] Defer public repository URL verification because GitHub publishing was postponed by the user.

## Public GitHub Upload — AbdelalieemMena

- [x] Defer creating the public repository under AbdelalieemMena until the user approves GitHub integration.
- [x] Defer pushing the project snapshot and verifying its GitHub URL until GitHub publishing resumes.

## Manus Republishing

- [x] Confirm the current Ajzakhana release is live on its Manus public domain and republish the latest stable checkpoint if needed.
- [x] Verify the live Manus URL and core routes after republishing.

## Home Theme and Interaction Polish

- [x] Add a persistent accessible light/dark mode toggle to the shared theme system and expose it on the Home navigation.
- [x] Add refined hover/focus motion to the Home in-app preview surfaces and preserve reduced-motion behavior.
- [x] Add tasteful Arabic identity patterns and visual cues to the Home page without reducing readability or performance.
- [x] Add or update tests, verify responsive rendering, and save a new production checkpoint.

## Follow-up Verification — Home Theme Polish

- [x] Remove the inline background override so the Arabic pattern renders on the Home page.
- [x] Save a new production checkpoint after the final Home theme and interaction verification.

## Pattern and Dark Mode Refinement

- [x] Soften and rebalance the Arabic background pattern so it supports rather than competes with the Home content.
- [x] Refine dark-mode background, text, border, card, and accent colors for warmer contrast and readability.
- [x] Run tests, production build, visual verification, and save a new checkpoint after the refinement.

## OAuth Invalid State Fix

- [x] Inspect the production OAuth state cookie, callback validation, redirect URL, and deployment configuration.
- [x] Fix the invalid OAuth state flow without weakening CSRF/state validation.
- [x] Add or update tests, verify login behavior, and build the OAuth fix; checkpoint publication remains the final step.

## OAuth Verification Follow-up

- [x] Add a focused OAuth state-guard assertion proving repeated unauthorized events cannot overwrite an in-flight state; publish the fix and request a real live sign-in retry if browser credentials are required.

## Logo, Section Links, and Install Icons

- [x] Link every Home “اعرف أكثر” action to its dedicated product space.
- [x] Prepare transparent adaptive logo variants from the supplied wordmark for light and dark modes.
- [x] Replace site branding, favicon, and mobile home-screen icon metadata with the new logo assets.
- [x] Add tests, verify routes and icon responses, run production checks, and save a new checkpoint.

## Branding Verification Follow-up

- [x] Verify every Home CTA now targets a semantically matching destination anchor, including عبادتي، علمي الشرعي، مكتبتي، والتايمر.
- [x] Verify square transparent 192x192 and 512x512 app icons are referenced by metadata and served successfully.
- [x] Save the final checkpoint containing the verified logo, CTA, and install-icon changes.

## Mobile Install, Smooth Scroll, and Dark Favicon

- [x] Add a smart mobile Install Prompt using the browser install event, with dismiss persistence and a manual iOS/unsupported-browser hint.
- [x] Add smooth scrolling for Home internal section links while preserving direct route navigation for dedicated pages.
- [x] Add a clearer dark-mode favicon and verify metadata, mobile behavior, tests, build, and a new checkpoint.

## Release Checkpoint Follow-up

- [x] Save and publish a checkpoint containing the mobile Install Prompt, smooth-scroll/hash navigation, and dark-mode favicon changes, then verify it as the reviewed release state.

## Header Logo Text

- [x] Remove only the visible “أجزخانة / AJZAKHANA” text label from the Home header while preserving the image logo.
- [x] Run focused checks, verify the header preview, and publish the change.

## Header Release Follow-up

- [x] Save and publish a checkpoint containing the Home header logo-text removal, then verify the published release reflects the updated header.

## Live Header Verification

- [x] Historical verification attempt on checkpoint 4e1f7acd failed because the public domain still served the old bilingual header text; this deployment gap was recorded and corrected by a later republish.

## Live Header Deployment Gap

- [x] Republish the header-only change explicitly and verify the public Manus domain no longer renders the bilingual header text.
- [x] Verify the public Manus release after republish checkpoint 46a2cdf5; the Home header contains only the graphic logo link and no bilingual text label.

## Navigation, Loading, Support, and Ownership

- [x] Keep the Home header sticky with a subtle shadow while scrolling.
- [x] Add a branded initial loading screen with the Ajzakhana logo before Home content appears.
- [x] Add a floating support button that opens quick contact/chat options.
- [x] Add ownership credit for engineer Abdelaleem Ahmed Mena.
- [x] Add an improvement-suggestion form that prepares the same submission for WhatsApp and email.
- [x] Add tests, verify responsive behavior and contact links, run production checks, and publish a checkpoint.

## Support Quick Contacts Follow-up

- [x] Add immediate WhatsApp, email, and phone actions inside the floating support panel before the suggestion form.
- [x] Add a focused render assertion proving the direct support links target the configured contact endpoints.

## Quran Wird, Motion, and API Polish

- [x] Add a subtle continuous pulse to the floating support button with reduced-motion support.
- [x] Verify the shared header remains sticky during page scrolling and preserve its offset behavior.
- [x] Add Quran wird selection by surah, juz, or hizb with saved preference and optional reader opening.
- [x] Add reciter selection for Al-Minshawi, Al-Husary, and Al-Banna with appropriate audio/read links.
- [x] Improve page-wide hover/focus motion without harming accessibility or touch behavior.
- [x] Audit existing API loading, error, empty, authorization, and external-service states; add tests, build, and publish.

## External API Failure Coverage

- [x] Add a focused test for Quran upstream failure mapping and verify the UI-facing BAD_GATEWAY contract.

## Quran Release Verification

- [x] Save and publish a new Manus checkpoint containing QuranWird, support pulse, sticky-header, and page-motion changes, then verify the public site loads the release.

## Unified Settings, Analytics, and Offline

- [x] Add a unified protected settings page for theme, sound, timezone, and Quran wird preferences.
- [x] Persist and apply timezone and audio preferences consistently across the app.
- [x] Add a weekly analytics dashboard comparing study, worship, and rest completion with accurate empty/loading/error states.
- [x] Add chart rendering and data aggregation tests for weekly analytics.
- [x] Add a Service Worker and offline app shell/cache strategy for Quran wird and tasks without caching private data unsafely.
- [x] Add offline queue/reconciliation behavior and tests for task updates and Quran wird access.

## Business Operations and Monetization Readiness

- [x] Review the business model and define safe admin workflows for users, access grants, pricing, discounts, and payment-readiness without activating payments.
- [x] Add admin-only business dashboard with user counts, user activity/contact status, access overrides, plans, prices, and discount windows.
- [x] Add secure authorization and audit logging for admin changes to access, pricing, discounts, and payment configuration.
- [x] Keep InstaPay and Vodafone Cash as disabled, configurable payment methods until explicit activation and testing approval.
- [x] Add tests for admin isolation, access-expiry rules, price/discount validation, and disabled payment methods.
- [x] Run full tests, TypeScript, production build, responsive/security review, and publish a checkpoint.

## Gap Fixes Before Release

- [x] Wire saved sound settings into FocusTimer completion audio with volume control.
- [x] Use the saved timezone as the source of truth for Today and weekly date boundaries.
- [x] Add weekly analytics aggregation and Analytics page render-state tests.
- [x] Fix Quran offline cache shape and make Today render cached data when API queries fail.
- [x] Add offline reconciliation tests for queued task and worship operations.
- [x] Add admin authorization, access-expiry, and disabled-payment behavior tests.

## Offline Coverage Gaps

- [x] Add a focused offline test proving QuranWird reads and renders cached wird data when the API/query fails or the app is offline.
- [x] Add a focused offline reconciliation test for queued save-worship operations, including local snapshot update and successful flush/removal when connectivity returns.
- [x] Run the targeted offline test suite again after adding the Quran/Worship coverage.

## Final Publication Gap

- [x] Save and publish a new WebDev checkpoint for the unified settings, analytics, offline, and business-dashboard release after the final passing test/build/security run.
- [x] Verify the published checkpoint on the public Manus domain after publication.

## Luxury Daily Experience

- [x] Simplify Quran Wird display to remove long ayah previews and keep clear mushaf/recitation actions.
- [x] Improve prayer times by city with a clear next-prayer countdown and remaining time for each prayer.
- [x] Add an electronic tasbih with dhikr selection, target quantity, tap counter, reset, and tasteful audio feedback.
- [x] Redesign Today and Space pages with a coordinated elegant classic-luxury visual system while preserving existing functionality and accessibility.
- [x] Add focused tests for simplified wird rendering, prayer countdown calculations, and tasbih behavior.
- [x] Run full tests, TypeScript, production build, responsive visual review, and publish a checkpoint.

## Luxury Loading Polish

- [x] Replace the Today loading state with a branded calm ritual scene that preserves the page hierarchy while data is loading.

## Final Release Verification

- [x] Save and publish the luxury daily experience checkpoint, then verify the public Today, Space, and Settings routes.

## Dark Theme Contrast and Custom Timer

- [x] Audit dark-mode icon, text, border, control, and status contrast across Today, Space, QuranWird, Tasbih, Settings, and shared navigation.
- [x] Fix dark-theme contrast tokens and component-specific colors so icons and controls remain visible without reducing light-theme fidelity.
- [x] Add a custom timer duration input in minutes alongside or replacing the preset choices, with validation and accessible feedback.
- [x] Preserve custom timer duration through the existing FocusTimer start/reset behavior and add focused tests.
- [x] Run full tests, TypeScript, production build, responsive dark/light screenshots, and publish the verified checkpoint.

## Mobile Brand Asset Refinement

- [x] Audit the current mobile app icon, favicon, manifest, and light/dark logo asset references.
- [x] Create a clearer phone-safe logo/icon treatment with a polished background and light/dark variants.
- [x] Create a six-color Ajzakhana palette image with names and HEX values for business and marketing use.
- [x] Connect the refined icon/logo assets to the mobile metadata without breaking existing branding.
- [x] Run asset checks, tests, TypeScript, production build, responsive mobile review, and publish the verified checkpoint.

## Attached Dark Icon and Admin Ownership

- [x] Refine the exact attached dark icon image with a clearer background, stronger contrast, and a polished phone-safe presentation while preserving the mark.
- [x] Create a six-color Ajzakhana palette image with exact names and HEX values.
- [x] Make abmena333@gmail.com the initial owner-admin and prevent other accounts from inheriting owner privileges.
- [x] Add an owner-controlled admin management flow so the owner can add or revoke additional admins with audit logging.
- [x] Add tests for owner-only admin management, admin isolation, and the updated icon metadata.
- [x] Run full tests, TypeScript, production build, responsive asset review, and publish the verified checkpoint.

## Dark Mode, Status Ticker, and Install Experience

- [x] Replace low-contrast dark-mode icons and controls with visible semantic accent colors across the affected pages.
- [x] Redesign the scrolling status ticker into a polished branded strip with readable contrast, spacing, and reduced-motion support.
- [x] Upgrade the mobile install prompt into an interactive branded install experience using the six-color Ajzakhana palette.
- [x] Use the light welcome icon treatment on the primary welcome background as requested.
- [x] Add/update focused tests and verify light/dark responsive rendering, TypeScript, production build, and publish a checkpoint.

## Dark Background Icon Variant

- [x] Use the light/alternate icon variant whenever the surrounding surface is dark, especially in BrandLoadingScreen.
- [x] Verify dark-mode icon contrast in loading, welcome, install, favicon, and app-shell contexts.
- [x] Add focused assertions and run tests, TypeScript, production build, responsive preview, and publish a checkpoint.

## Bottom Loading Bar and Install Motion

- [x] Redesign the bottom loading/status bar to feel lighter, more branded, and visually coherent with the new palette.
- [x] Improve dark-mode text, button, and link contrast with clear hover and focus-visible feedback.
- [x] Add smooth entrance, reveal, and interaction transitions to the install prompt while preserving accessibility and reduced-motion support.
- [x] Add focused render/style assertions and run full tests, TypeScript, production build, responsive preview, and publish a checkpoint.

## Quran Audio, An-Nawawi Forty, and Global Contrast

- [x] Audit project-wide heading, label, body, link, and form colors in light and dark themes, prioritizing Quran Wird.
- [x] Use the dark favicon on light surfaces and the light/alternate favicon on dark surfaces consistently across metadata and in-app brand contexts.
- [x] Verify and fix the selected Quran reciter audio API URLs and add visible audio playback states/errors.
- [x] Add the complete Forty Hadith of Imam An-Nawawi in a dedicated, well-formatted section with polished light/dark styling.
- [x] Add/update tests, run TypeScript and production build, review responsive screens, and publish a checkpoint.

## Supplied Favicon and Home Navigation

- [x] Use the supplied favicon-light.png as the website favicon and mobile app icon assets.
- [x] Keep the Home page navigation bar sticky during scrolling on desktop and mobile.
- [x] Add the supplied icon beside the «أجزخانة» label in the «ابدأ مساحتك الآن» CTA.
- [x] Add focused tests, verify metadata and responsive rendering, run TypeScript and production build, and publish a checkpoint.

## Final Theme Polish

- [x] Match the dark-mode Ajzakhana logo to the light heading color used in the dark hero.
- [x] Redesign the calendar surface and states for clear dark-mode contrast.
- [x] Improve dark-mode icon backgrounds, strokes, and active states across the product shell.
- [x] Refine the light-mode Home navbar palette, active state, and hover/focus styling.
- [x] Add focused tests, verify both themes responsively, run TypeScript and production build, and publish the final checkpoint.

## Theme Motion, Calendar Legend, and Accent Color

- [x] Add comfortable light/dark theme transition animations with reduced-motion support.
- [x] Add a color legend below the calendar explaining scheduled event and task colors.
- [x] Add an app setting for choosing a personal primary/accent color with persistence and safe application.
- [x] Add focused tests, verify responsive theme/settings/calendar behavior, run TypeScript and production build, and publish a checkpoint.

## Quran Recitation Playback Fix

- [x] Trace the selected-reciter audio URL from server output through QuranWird into the browser audio element.
- [x] Verify the three reciter endpoints and fix URL/path or browser playback compatibility issues.
- [x] Add a reliable playback fallback and accurate loading/error states instead of a generic failure message.
- [x] Add focused tests, run TypeScript and production build, verify playback behavior, and publish a checkpoint.

## Final Theme Consistency Pass

- [x] Remove unintended browser-selection blue highlights and any low-contrast text treatment in the affected product preview.
- [x] Harmonize headings, status labels, card surfaces, and icons with the Ajzakhana palette in light and dark themes.
- [x] Improve prayer, task, Quran wird, and weekly metric card states without changing their behavior.
- [x] Add focused visual assertions, run tests, TypeScript, production build, responsive previews, and publish a checkpoint.

## Full Wordmark Loading Screen

- [x] Replace the square icon shown in BrandLoadingScreen with the complete Ajzakhana wordmark/logo.
- [x] Preserve readable light/dark wordmark treatment and responsive sizing on the loading background.
- [x] Add/update focused assertions, run tests, TypeScript, production build, preview, and publish a checkpoint.

## Published Loading Screen Correction

- [x] Compare the published loading screen asset references with the local BrandLoadingScreen implementation.
- [x] Correct any deployment/cache/source mismatch so the full Ajzakhana wordmark is served visibly.
- [x] Verify the live published response and screenshot after republishing; update tests if needed.

## Timer and Next Prayer Correction

- [x] Make the landing preview timer start from the user-selected duration instead of the fixed 25-minute demo value.
- [x] Make the preview and Today prayer schedule choose the actual next prayer from current time and user timezone, including Fajr and next-day rollover.
- [x] Add focused tests for custom timer values, Fajr as next prayer, and after-Isha rollover; run full checks and publish a checkpoint.

## Vite HMR WebSocket Fix

- [x] Inspect Vite HMR and WebDev dev-server configuration causing the browser to target localhost:5173.
- [x] Correct the WebSocket/HMR host or protocol configuration without hardcoding a deployment port.
- [x] Restart services, verify browser console/network behavior, run TypeScript and production build, and publish a checkpoint if project files change.

## Figma Design Conversion

- [x] Inspect the current session for an available Figma connector or supported file-creation route.
- [x] Prepare an editable Figma-compatible design matching the supplied mobile mockup, including RTL screens, components, colors, and spacing.
- [x] Verify the design artifact and provide a working share/import link without inventing a Figma URL.

## Full Product Operational Audit

- [x] Inventory all routes, protected procedures, database modules, and automated tests.
- [x] Run the complete test suite, typecheck, production build, and HTTP smoke checks.
- [x] Exercise public and protected routes plus core feature flows in the browser and record visual/runtime results.
- [x] Audit user isolation, admin permissions, external APIs, offline behavior, and scheduled-work boundaries.
- [x] Fix confirmed regressions, rerun the full verification suite, and publish an audit report with evidence.

## Vite HMR WebSocket Follow-up

- [x] Reproduce and identify the actual HMR websocket host, protocol, and port used by the proxied browser.
- [x] Configure proxy-aware HMR without hardcoding a deployment port or breaking local development.
- [x] Restart services, verify browser and server logs, rerun checks, and save a published checkpoint.

## Code Splitting Performance Follow-up

- [x] Measure the current production bundle sizes and identify route/library hotspots.
- [x] Add safe lazy loading for non-home routes and heavy chart/motion modules with a shared loading fallback.
- [x] Verify route navigation, tests, TypeScript, production build, and compare bundle sizes before and after.
- [x] Save a published checkpoint for the optimized release.

## Canvas, Audio, Favorites, and عبادتي Update

- [x] Inspect the current Canvas add flow, checklist data model, Quran reader/audio UI, favorite-link settings, and sidebar navigation.
- [x] Fix the Canvas add action and provide a polished checklist experience with clear success, empty, and error states.
- [x] Remove the unreliable reciter selector and Quran audio controls from the user-facing UI; keep Quran reading/Wird navigation usable.
- [x] Add protected favorite Sheikh/podcast link settings with validation, persistence, edit, delete, and direct-open actions.
- [x] Move Hisn Muslim, Quran Wird, and An-Nawawi Forty under a dedicated عبادتي sidebar section and verify navigation.
- [x] Update focused Vitest coverage, run the full test suite, TypeScript, production build, and save a published checkpoint.

## Space and Wird Commercial Fix

- [x] Reproduce and fix the Canvas add action from the Space page, including server persistence and visible success/error feedback.
- [x] Test Space end to end with realistic Computer Engineering student spaces, tasks, study goals, checklists, and deletion/edit flows.
- [x] Replace the negative Quran audio warning with verified working playback links or remove audio UI and copy entirely, then redesign the Wird presentation commercially.
- [x] Add focused tests, run TypeScript, full Vitest, production build, responsive previews, and save a checkpoint.

## Telegram Community and Quran Audio Follow-up

- [x] Add the Ajzakhana Telegram community link to the footer, Space page, welcome message, and a suitable Home section.
- [x] Review Quran.Foundation audio documentation and verify a working public playback route or remove Quran audio UI and copy completely.
- [x] Update focused tests, run full checks and production build, and save a published checkpoint.

## Welcome Telegram Animation and Brand Buttons

- [x] Add a smooth entrance animation for the Telegram community link inside the welcome dialog.
- [x] Align welcome-dialog Telegram, skip, and primary buttons with the Ajzakhana brand palette and accessible hover/focus states.
- [x] Update focused UI assertions, run TypeScript, tests, production build, responsive preview, and save a published checkpoint.

## Zain and Lyon Brand Typography

- [x] Inspect the supplied Zain and Lyon font archives and identify usable font files and weights.
- [x] Add the fonts through the project asset workflow and configure Zain as the primary font and Lyon as the secondary display font.
- [x] Tune typography, spacing, and brand color contrast across light and dark themes.
- [x] Update focused assertions, run TypeScript, full tests, production build, responsive visual review, and save a published checkpoint.

## Direct Font Files Follow-up

- [x] Replace the previous uploaded font assets with the directly supplied Zain and Lyon files.
- [x] Apply Zain and Lyon with a readable Arabic fallback strategy for long text while preserving the requested brand hierarchy.
- [x] Verify light/dark typography, update tests, run TypeScript, full tests, production build, preview, and save a published checkpoint.

## Mobile App Sizing and Responsive Polish

- [x] Audit mobile breakpoints, typography scale, spacing, cards, buttons, navigation, dialogs, and horizontal-overflow risks.
- [x] Apply a coherent mobile-first sizing system for Zain body text and Lyon display headings.
- [x] Tune Home, Today, Space, عبادتي, rooms, settings, analytics, and admin views for phone widths and touch targets.
- [x] Run mobile/desktop visual checks, TypeScript, full tests, production build, and save a published checkpoint.

## Favorite Sources in Space

- [x] Add per-user favorite source persistence with source name, type, URL, and last-opened timestamp.
- [x] Add validated create, list, open-tracking, and delete procedures for favorite sources.
- [x] Build a branded «مصادري المفضلة» section in Space with an encouraging empty state, add form, cards, and direct-open actions.
- [x] Add tests for user isolation, validation, CRUD flow, empty state, responsive layout, TypeScript, production build, and checkpoint.

## University Student Competitor Analysis

- [x] Review alwarshah.com, nafes.app, and muthabr.com/ar using their public product, positioning, and UX evidence.
- [x] Compare competitor strengths and gaps against Ajzakhana's current student, worship, collaboration, and business features.
- [x] Produce a prioritized differentiation roadmap and practical monetization hypotheses for university students.

## University Student Workspace

- [x] Add a dedicated per-user favorite_sources table with source metadata, optional subject link, open count, and UTC last-opened tracking.
- [x] Add university terms, subjects, exams, focus-session subject/activity links, and ownership-safe tRPC procedures.
- [x] Extend study rooms into course/capstone rooms with room goals, session minutes, meeting notes, and completion progress.
- [x] Build responsive RTL UI for favorite sources, terms/subjects/exams, linked focus sessions, and course/capstone room summaries.
- [x] Add Vitest coverage for validation, CRUD, open tracking, user isolation, room progress, and focus-session links.
- [x] Run TypeScript, full tests, production build, responsive preview, and save a published checkpoint.

## Academic Timeline, Team Leadership, and Smart Reminders

- [x] Add a protected subject-detail route with a unified timeline for sources, exams, focus sessions, items, and overdue state.
- [x] Add team-leader role/permissions for course and capstone rooms, including safe promotion/demotion by the owner.
- [x] Allow leaders to edit meeting notes after a room session is completed, with ownership and membership checks.
- [x] Add smart exam and overdue-goal notification generation with deduplication, timezone-aware dates, and unread/seen controls.
- [x] Build responsive RTL UI for subject detail, leader controls, editable completed-session notes, and notification center.
- [x] Add Vitest/E2E coverage for timeline aggregation, leader authorization, note editing, reminder rules, deduplication, and isolation.
- [x] Run TypeScript, full tests, production build, responsive preview, and save a published checkpoint.

## Final Theme Color Audit

- [x] Audit hard-coded brand colors, semantic theme tokens, and light/dark background pairings across all user-facing pages.
- [x] Correct low-contrast text, icon, button, border, badge, calendar, and navigation combinations in both themes.
- [x] Verify palette consistency against the agreed Ajzakhana plum, cream, rose, teal, and gold identity without introducing unrelated colors.
- [x] Run color contrast checks, TypeScript, tests, production build, responsive screenshots, and save a published checkpoint.

## Branded Loading and University Student Visual

- [x] Audit all loading and skeleton states to identify where the main Ajzakhana wordmark should appear.
- [x] Create an AI-generated university-student identity visual that fits the approved Ajzakhana palette and works in both themes.
- [x] Build a shared loading screen with a clear main wordmark and a subtle fracture-and-reassembly transition.
- [x] Integrate the loading treatment into page-level loading states without harming accessibility, reduced motion, or performance.
- [x] Verify logo clarity, icon contrast, theme compatibility, TypeScript, tests, production build, responsive screenshots, and save a published checkpoint.

## Loading Logo Theme Contrast Follow-up

- [x] Verify every loading fallback renders the main wordmark, not only a generic skeleton or blank surface.
- [x] Verify light loading backgrounds use the plum wordmark and dark loading backgrounds use the teal/light wordmark with readable contrast.
- [x] Add regression coverage for logo-theme pairing and publish a verified checkpoint.

## Loading Fade Transition

- [x] Add a staged loading state so the branded loader fades out before unmounting.
- [x] Add a smooth first-appearance transition for the main application surface without delaying interaction unnecessarily.
- [x] Preserve reduced-motion behavior and add regression coverage for the staged timing and accessibility state.
- [x] Run TypeScript, tests, production build, responsive preview, and save a published checkpoint.

## Zain Display Selector Refinement

- [x] Identify the Home headline selector and all matching display-text selectors that currently use Lyon.
- [x] Apply Zain consistently to the requested headline and matching selectors while preserving readable fallback behavior for long copy.
- [x] Add regression coverage for the selector-to-font contract and run TypeScript, tests, build, and responsive preview before publishing.

## Transparent University Student Hero

- [x] Remove the Unsplash demo-credit sentence from the footer.
- [x] Create a clean transparent-background university-student visual inspired by the supplied composition and aligned with Ajzakhana colors.
- [x] Replace the current student identity panel with an original Ajzakhana content-first hero composition using the transparent visual.
- [x] Verify Arabic copy, light/dark contrast, responsive cropping, TypeScript, tests, production build, and save a published checkpoint.

## Vector Student Hero Refinement

- [x] Replace the current student cutout with a clean vector-style transparent asset and ensure no checkerboard, panel, or image background is visible.
- [x] Rebuild the student identity section as a restrained Ajzakhana composition with the vector integrated directly into the branded background.
- [x] Reformat «يومك له شكلٌ أجمل حين يكون لك.» with Zain, intentional line breaks, and a readable responsive type scale.
- [x] Add regression coverage and verify light/dark contrast, responsive screenshots, TypeScript, tests, production build, and a published checkpoint.

## Sidebar Favorites and Select Contrast

- [x] Add a clear «مصادري المفضلة» navigation item to the authenticated sidebar and keep its route easy to reach on mobile.
- [x] Audit the shared Select primitives and every current Select usage for trigger, popover, option, selected, placeholder, and disabled-state contrast.
- [x] Fix light/dark Select backgrounds and text so all options are readable before hover, including native-looking open menus where possible.
- [x] Add regression coverage for sidebar navigation and Select theme contrast, then run TypeScript, tests, build, responsive screenshots, and publish a checkpoint.

## Transparent Vector Background Fix

- [x] Remove the current student asset if it exposes white or checkerboard pixels behind the people.
- [x] Create a verified true-transparent vector-style student asset whose palette harmonizes with the active Ajzakhana background.
- [x] Integrate the new asset without a panel, white box, checkerboard, or mismatched halo.
- [x] Add regression coverage and verify Home in light/dark responsive previews, then publish a checkpoint.

## Full Color Contrast Pass

- [x] Audit the affected page and shared theme tokens for low-contrast foreground/background pairings in both themes.
- [x] Normalize base surfaces and body text before refining cards, headings, controls, and icons.
- [x] Correct cards, headings, buttons, inputs, selects, badges, navigation, and icons section by section without introducing off-brand colors.
- [x] Add unit tests for approved palette tokens, dark/light foreground pairings, and key component contrast contracts.
- [x] Run full tests, TypeScript, production build, responsive theme screenshots, and save a published checkpoint.

## Final Contrast Verification

- [x] Correct inherited text and icon colors inside branded dark surfaces in both light and dark themes.
- [x] Verify Rooms and Space visual hierarchy after the contrast correction.
- [x] Run the full Vitest suite, TypeScript check, and production build before checkpoint publication.

## Home Hero Headline UX Polish

- [x] Reduce and reorder the «يومك له شكلٌ أجمل حين يكون لك.» headline for stronger hierarchy and responsive readability.
- [x] Improve light/dark contrast for the headline, supporting copy, and eyebrow label.
- [x] Add regression coverage and complete responsive verification, typecheck, full tests, production build, and checkpoint publication.

## Full Hosting Code and Product Review

- [x] Inventory routes, components, server procedures, database modules, integrations, and test coverage.
- [x] Review frontend/backend code quality, ownership checks, cache invalidation, error handling, and integration contracts.
- [x] Run integration and user-journey tests across auth, academic planning, Today, worship, Canvas, rooms, notifications, settings, analytics, offline, and admin flows.
- [x] Audit all user-facing text colors, backgrounds, controls, badges, navigation states, and icon contrast in light and dark themes.
- [x] Fix confirmed bugs, remove dead or duplicated code, and improve clean-code structure without changing intended behavior.
- [x] Run full verification, responsive screenshots, production build, and publish a review checkpoint with an actionable audit report.

## Hosting Review Fixes

- [x] Pair the browser favicon with the active light/dark theme.
- [x] Remove unused Quran audio/reciter fields from the client snapshot model.
- [x] Patch critical/high runtime dependency advisories and make pnpm workspace configuration effective.
- [x] Re-run integration/user-journey tests, color/icon review, production build, and publish the hosting review checkpoint.

## Express, Monitoring, and Mobile Release Follow-up

- [x] Confirm current Express compatibility, route patterns, body-parser behavior, and dependency audit state before migration.
- [x] Migrate to Express 5 only if compatibility checks and focused route/OAuth tests pass; otherwise document a safe blocked migration and keep Express 4 hardened.
- [x] Add production-safe request/error metrics for 5xx, 413, and tRPC latency without logging secrets or personal data.
- [x] Add mobile journey coverage and a real-device Android/iOS verification checklist for install, theme, navigation, rooms, settings, and offline behavior.
- [x] Run full tests, typecheck, production build, HTTP/UI smoke checks, update the release report, and publish the verified checkpoint.

## Hero Headline Contrast Follow-up

- [x] Set «يومك له شكلٌ أجمل» to a clearly visible light brand color in the Hero.
- [x] Set «يومك، كما تريده.» to the approved warm white and verify both themes and mobile sizing.
- [x] Add or update regression coverage, run verification, and publish the UI correction.

## Full Copy Contrast Follow-up

- [x] Inventory muted and explicit text colors across Home, Today, Space, Rooms, Settings, Calendar, worship, and admin surfaces.
- [x] Replace low-contrast text/icon pairings with semantic high-contrast brand tokens for light and dark themes.
- [x] Add regression coverage, run full verification and responsive theme review, and publish the correction.

## Specific Copy Contrast Fix

- [x] Audit the exact locations and background surfaces for the three Home copy lines and the Today headline.
- [x] Apply semantic light/dark contrast tokens to the copy and any adjacent eyebrow or feature label.
- [x] Add regression assertions, verify the published route responsively, and publish the correction.

## Full Brand Color System Audit

- [x] Inventory every route, page, shared component, explicit color class, CSS token, icon, button, form control, card, navigation state, and dark-mode override.
- [x] Centralize the six approved brand colors and semantic surface/text/icon tokens in the main theme contract.
- [x] Replace low-contrast text and icon pairings according to their immediate background, including dark cards inside light pages.
- [x] Add automated contrast/token regression coverage and verify key routes in both themes at desktop and mobile sizes.
- [x] Run full tests, TypeScript, production build, update the audit report with changed files, and publish the stable correction.

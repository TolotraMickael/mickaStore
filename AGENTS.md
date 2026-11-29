# AGENTS.md

MickaStore is a **static multi-page app** built with Vite from HTML + ESM JavaScript + compiled Tailwind CSS for a Malagasy game top-up / game-account resale store. JS uses ESM entry files under `js/entries/`; modules also assign their exports to `globalThis` so the existing vanilla-JS globals keep working. TypeScript is configured for editor checking (`tsconfig.json`, `checkJs: false`), and CI runs model, Edge, build and Playwright checks. Supabase is optional (`js/core/config.js`): when configured it handles auth, the game catalog, player profiles, Google OAuth, marketplace listings (`create_account_listing`), reservations, account-checkout payments (`submit_account_payment`), top-up orders, notifications and private proof files; admin auth is Supabase-only. The `js/core/PaymentProvider.js` + `supabase/functions/*` payment module is a scaffold **not wired into any page**.

## Run and verify

- Install dependencies once: `npm install` (`package-lock.json` is committed).
- Dev server: `npm run dev` (Vite), then open the URL it prints (local mode works with an empty `js/core/config.js`).
- Syntax-check changed JS: `npm run syntax`.
- Model/admin/payment tests: `npm test` (uses `tests/helpers/model.js`, which strips `export` before loading sources into the `vm` realm).
- Payment scaffold tests: included in `npm test` (loads `js/core/PaymentProvider.js`, which no page imports); Edge typecheck: `npx --yes deno check supabase/functions/payment-create/index.ts supabase/functions/payment-simulate/index.ts supabase/functions/payment-webhook/index.ts supabase/functions/_shared/payment_test.ts`; Edge tests: `npx --yes deno test --allow-env supabase/functions/_shared/payment_test.ts`.
- CSS: edit `tailwind.config.js` / `Css/tailwind.input.css`, then run `npm run css` to regenerate `Css/tailwind.generated.css` (committed). Do not re-add the Tailwind CDN script or inline `tailwind.config` to HTML.
- Typecheck: `npm run typecheck` (`tsc --noEmit`, `checkJs: false`).
- Build: `npm run build` regenerates CSS, emits Vite output to `dist/` (gitignored), and copies legacy `images/` into `dist/images/` via `vite.config.mjs` because those paths are built from JS strings. For local/CI builds use an empty `window.MICKASTORE_CONFIG = {}` in `js/core/config.js`; `js/core/config.example.js` contains placeholder Supabase values and must not be copied as-is for E2E.
- E2E: `npx playwright install chrome` once, then `npm run test:e2e`; `playwright.config.mjs` starts Vite automatically and uses Chrome.
- No JS lint script. Verify manually: storefront (`index.html`) -> reserve an account -> `checkout.html` -> admin (`admin.html`). See `supabase/PAYMENTS.md` before touching payments.
- Deploy (Vercel): `vercel.json` runs `node tools/build-vercel.mjs`; it writes `js/core/config.js` from `SUPABASE_URL`, `SUPABASE_ANON_KEY` and optional `WHATSAPP_PHONE`, runs `npm run build`, then restores the previous config. Set those variables in the Vercel project. `js/core/config.js` is gitignored and never committed.
- Remaining CDN assets (Lucide, Google Fonts, QR API) require network access; E2E aborts these requests. The Supabase SDK is no longer loaded from a CDN.
- Model tests load sources inside a Node `vm` realm with a fake `MickaBackend`; there is no DOM. Nested objects created inside the vm can fail `assert.deepEqual` identity checks, so assert scalar fields/properties.

## Entrypoints

- `index.html` - main SPA; `[data-component]` placeholders are filled by templates in `js/**/*.js` (global, modals, market, checkout, admin).
- `checkout.html` - account-purchase checkout (account cart items only).
- `admin.html` - moderation, payment validation, audit, simulated SMS.
- `Pages/Historique.html`, `Pages/Profil.html` - legacy standalone pages, not linked from the SPA. They now redirect to `../index.html#historique` / `../index.html#profil`; work in the SPA instead of extending them.
- `Backup/Acode_backup_*.backup` - Acode editor settings JSON, not source. Ignore it.

## Script wiring

- ESM entry files are `js/entries/store.js`, `js/entries/checkout.js`, and `js/entries/admin.js`; each HTML page loads exactly one `<script type="module">`. Do not re-add `<script defer>` chains.
- Modules export their declarations and also assign them to `globalThis` so legacy vanilla-JS globals keep working. `tests/helpers/model.js` strips `export` before loading sources into a Node `vm`.
- JS is grouped by role: `js/core/` (models, Supabase client, dialog, payment scaffold), `js/components/` (global shell), `js/modals/`, `js/market/` (SPA storefront, including `js/market/controllers/` split controllers), `js/checkout/`, `js/admin/`. CSS stays in `Css/`, redirect pages in `Pages/`, HTML entrypoints at the repo root.
- Import order in entry files preserves the old boot order. SPA: config -> SupabaseClient -> Model -> Views -> StoreModel -> MarketViews -> `controllers/*` -> MarketControllers -> component templates -> Dialog -> app. Admin: config -> SupabaseClient -> StoreModel -> Model -> admin templates -> Components -> Dialog -> Admin. Checkout: config -> SupabaseClient -> StoreModel -> Model -> checkout templates -> Toast -> Components -> Checkout (no dialog).
- Component files register `window.MickaComponents[name]`; `Components.mount()` runs at boot and replaces matching `[data-component]` placeholders. `Components.js` only needs to load before the page's boot script, so template order is flexible.
- Use `MickaDialog.confirm(options)` / `MickaDialog.prompt(options)` from `js/core/Dialog.js` instead of native `confirm()`/`prompt()`. Both return Promises; prompt returns `null` on cancel. Include `data-component="dialog-modal"` and `js/modals/DialogModal.js` on any page that uses them. `checkout.html` intentionally has no dialog and uses its own `checkoutToast`/inline error UI. `js/app.js` supports `#boutique`, `#historique` and `#profil`; `#home` and `#comptes` are legacy aliases that select the matching boutique tab.
- Accueil and Boutique are one screen: only `data-page="boutique"` remains in the nav. `js/market/controllers/ShopTabsController.js` toggles `#page-home` (Recharges par ID) and `#page-comptes` (Comptes prêts), shows `#shop-tabs` / `#shop-proofs`, and rewrites the hash to `#boutique`. Keep the two business flows separate behind the tabs.
- Header nav is `#desktop-nav`; mobile bottom nav is `#bottom-nav`. Both share the `.nav-cart-btn` class and are wired to the same click handler in `js/app.js`; do not reuse a single DOM id for both.
- `js/app.js` guards boot with `window.__mickaStoreBooted`; `js/admin/Admin.js` uses `window.__mickaAdminBooted`. Keep these guards.
- When Supabase is configured, await `AuthModel.hydrateBackendSession()` before auth-dependent rendering (`js/app.js`, `js/checkout/Checkout.js`). Admin auth is **Supabase-only**: `AdminAuthModel.login()` fails without a backend and requires `profiles.role === "admin"`.
- Many modules still start with `// @ts-nocheck`; `tsconfig.json` has `checkJs: false`. `js/market/Controllers.js` is now a legacy stub: the real classes live in `js/market/controllers/*.js`.

## Optional Supabase / payment scaffold

- `js/core/config.js` (template: `js/core/config.example.js`) is gitignored; never commit it or put a `service_role` key in it. `js/core/config.js` and `js/core/SupabaseClient.js` (`MickaBackend`) are imported by all three ESM entry files. Auth, catalog (`GameModel.hydrateBackendCatalog()`), and player profiles use it when configured and fall back to `localStorage`/static data; default `paymentProvider` is `manual`. `whatsappPhone` (optional, env `WHATSAPP_PHONE` on Vercel) enables the pre-filled WhatsApp CTA via `whatsappLink()` from `js/core/StoreModel.js`.
- `js/core/PaymentProvider.js` (`PaymentService`, `MockPaymentProvider`) is **not referenced by any HTML**.
- `supabase/migrations/0001_init.sql`, `0002_seed.sql`, `0003_payment_attempts.sql`, `0004_security_hardening.sql`, `0005_manual_payment_hardening.sql`, `0006_proof_storage.sql`, and `0007_reservation_cron.sql` define tables, RPCs, triggers, RLS, payment status/uniqueness guards, private proof storage and optional reservation-expiry cron, but are applied manually (Supabase SQL editor or `supabase db push`); the app does not run them.
- `supabase/functions/payment-create`, `payment-simulate`, and `payment-webhook` are deployed manually and use only server-side `service_role`. `payment-simulate` and the mock adapter are sandbox-only.
- If wiring `PaymentProvider.js`, load it after `js/core/config.js` -> `js/core/SupabaseClient.js` and before consumers, and keep only the public anon key client-side (never `service_role`). `supabase/PAYMENTS.md` documents env vars and verification; `supabase/AUTH.md` documents session/public-session behavior and auth limits.
- Google login uses `AuthModel.loginWithGoogle()`: with Supabase configured it checks the provider setting and reports when Google is disabled; without Supabase it keeps the simulated email prompt. `MickaBackend.signInWithGoogle()` remains an OAuth scaffold.

## State and business rules

- localStorage keys: `mickastore_users`, `mickastore_current_user`, `mickastore_user`, `mickastore_cart`, `mickastore_orders`, `mickastore_game_accounts`, `mickastore_transactions`, `mickastore_notifications`, `mickastore_sms_log`, `mickastore_audit_log`, `mickastore_admin_session`, `mickastore_mock_payments`, `theme`.
- `GameModel.init()` seeds 3 static games; `hydrateBackendCatalog()` replaces them from Supabase `games`/`products` when available, otherwise the static catalog stays active.
- Admin login is **Supabase-only**: `AdminAuthModel` signs in through `MickaBackend.signInWithPassword()` and requires `profiles.role === "admin"`; without Supabase it throws. The legacy local `admin@mickastore.mg` / `admin123` account is purged at boot by `AuthModel.init()` and never written to `localStorage`. Sessions are kept in memory and last 60 minutes.
- `AccountStoreModel.load()` seeds 5 demo accounts when the accounts key is absent or empty **and Supabase is not configured**. With Supabase configured it starts empty and hydrates from the backend. Clearing localStorage resets demo data.
- Account statuses: `en_attente` -> `en_ligne`/`rejete`; a reservation is `reserve` for `RESERVATION_MINUTES = 15`; admin validation sets `vendu`. `ReservationTicker` and checkout release expired reservations; with Supabase configured the same flow runs through `reserve_account`, `release_account`, `expire_reservations`, and `submit_account_payment` (see `supabase/migrations/0004_security_hardening.sql`).
- Top-up items are paid immediately from `UserModel.balanceAr`: locally with a `MickaDialog` recharge flow, or through `purchase_topup` when `requireBackend: true` (no local fake recharge in that mode; admin credits the balance). Account items go through `checkout.html` and manual admin validation. Checkout ignores non-account cart items.
- With `requireBackend: true`, transactions, notifications, orders and admin audit/SMS are read from Supabase and local persistence is skipped for those datasets; `StoreModel.hydrateBackend()` hydrates user-facing datasets after `AuthModel.hydrateBackendSession()`, while admin audit/SMS are read in `js/admin/Admin.js`.
- Player UID/nickname profiles are persisted in `mickastore_user` and, when Supabase is configured, synced to `player_profiles` by `UserModel.hydrateBackendPlayerProfiles()` / `persistBackendPlayerProfile()`.
- Payment operator numbers/holders and the support phone are hardcoded in `js/core/StoreModel.js` (`PAYMENT_OPERATORS`, `ADMIN_SMS_PHONE`).
- `MarketNotifications` (in `js/core/StoreModel.js`) is the single source for payment/seller notifications and simulated SMS. Reuse it instead of duplicating notification logic in `js/checkout/Checkout.js`/`js/admin/Admin.js`.
- `TransactionStoreModel.createMany()` writes all transactions in one save and throws on quota failure; `js/checkout/Checkout.js` catches it and keeps the form usable. Preserve this behavior.

## Conventions and gotchas

- UI copy is French; keep user-facing text French and prices in Ar.
- Styling is inline Tailwind utilities plus custom rules in `Css/Styles.css`; custom colors are `instagram.*`; dark mode is the `dark` class on `<html>`, persisted under `theme`.
- Escape user text before `innerHTML` with `escapeHtml` from `js/core/StoreModel.js` (or local `esc`/`checkoutEscape`/`adminEscape` helpers). Account titles/descriptions/seller names and notification text are user-controlled and were historically a stored-XSS vector.
- Proof images are base64 data URLs in localStorage mode; with `requireBackend: true` they are uploaded to the private `account-proofs` Supabase bucket and read through signed URLs (`MickaBackend.uploadFile` / `createSignedUrl`, migration `0006`). `Storage.save` can fail silently, so use the checked `TransactionStoreModel.createMany` path for local transactions.

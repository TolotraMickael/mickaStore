# AGENTS.md

MickaStore is a **static prototype** (HTML + Tailwind CDN + vanilla-JS globals) for a Malagasy game top-up / game-account resale store. There is no package manager, bundler, build step, or CI. Supabase is optional (`Script/config.js`): when configured it handles auth, the game catalog, player profiles, and Google OAuth; marketplace accounts, checkout/transactions, admin auth, top-up orders, and SMS simulation stay local. The `Script/PaymentProvider.js` + `supabase/functions/*` payment module is a scaffold **not wired into any page**.

## Run and verify

- Serve over HTTP (localStorage, QR links, and checkout assume an origin): `python3 -m http.server 8000`, then open `http://localhost:8000/index.html`.
- Syntax-check changed JS: `for f in Script/*.js components/*.js tests/*.js; do node --check "$f" || break; done`.
- Model tests: `node --test tests/auth-model.test.js tests/game-model.test.js tests/user-model.test.js`.
- Payment tests: `node --test tests/payment-provider.test.js`; Edge typecheck: `npx --yes deno check supabase/functions/payment-create/index.ts supabase/functions/payment-simulate/index.ts supabase/functions/payment-webhook/index.ts supabase/functions/_shared/payment_test.ts`; Edge tests: `npx --yes deno test --allow-env supabase/functions/_shared/payment_test.ts`.
- No package manager or lint scripts. Verify manually: storefront (`index.html`) -> reserve an account -> `checkout.html` -> admin (`admin.html`). See `supabase/PAYMENTS.md` before touching payments.
- CDN assets (Tailwind, Lucide, Google Fonts, QR API, Supabase SDK) require network access.
- Model tests load `Script/Model.js` inside a Node `vm` realm with a fake `MickaBackend`; there is no DOM. Nested objects created inside the vm can fail `assert.deepEqual` identity checks, so assert scalar fields/properties.

## Entrypoints

- `index.html` - main SPA; `[data-component]` placeholders are filled by `components/*.js`.
- `checkout.html` - account-purchase checkout (account cart items only).
- `admin.html` - moderation, payment validation, audit, simulated SMS.
- `Pages/Historique.html`, `Pages/Profil.html` - legacy standalone pages, not linked from the SPA. They now redirect to `../index.html#historique` / `../index.html#profil`; work in the SPA instead of extending them.
- `Backup/Acode_backup_*.backup` - Acode editor settings JSON, not source. Ignore it.

## Script wiring

- No modules or bundler: files expose globals with `const`/`class` and load via `<script defer>`; order matters.
- Script order is per page and not uniform. All pages load `config.js` -> `SupabaseClient.js` first. SPA (`index.html`): `Model.js` -> `Views.js` -> `StoreModel.js` -> `MarketViews.js` -> `Controllers.js` -> `MarketControllers.js`; then component templates; `Script/Dialog.js`; finally `Script/app.js`. Admin: `StoreModel.js` -> `Model.js` -> admin templates -> `components/Components.js` -> `Script/Dialog.js` -> `Script/Admin.js`. Checkout: `StoreModel.js` -> `Model.js` -> checkout templates -> `components/Components.js` -> `Script/Checkout.js` (no dialog).
- Component files register `window.MickaComponents[name]`; `Components.mount()` runs at boot and replaces matching `[data-component]` placeholders. `Components.js` only needs to load before the page's boot script, so template order is flexible.
- Use `MickaDialog.confirm(options)` / `MickaDialog.prompt(options)` from `Script/Dialog.js` instead of native `confirm()`/`prompt()`. Both return Promises; prompt returns `null` on cancel. Include `data-component="dialog-modal"` and `components/DialogModal.js` on any page that uses them. `checkout.html` intentionally has no dialog and uses its own `checkoutToast`/inline error UI. `app.js` supports `#home`, `#historique`, `#profil`, and `#comptes` deep links.
- `app.js` guards boot with `window.__mickaStoreBooted`; `Admin.js` uses `window.__mickaAdminBooted`. Keep these guards.
- When Supabase is configured, await `AuthModel.hydrateBackendSession()` before auth-dependent rendering (`app.js`, `Checkout.js`); admin auth remains local.
- Most scripts start with `// @ts-nocheck`; do not assume TypeScript or build tooling.

## Optional Supabase / payment scaffold

- `Script/config.js` (template: `Script/config.example.js`) is gitignored but already exists locally; never commit it or put a `service_role` key in it. `config.js` and `Script/SupabaseClient.js` (`MickaBackend`) are loaded by `index.html`, `checkout.html`, and `admin.html`. Auth, catalog (`GameModel.hydrateBackendCatalog()`), and player profiles use it when configured and fall back to `localStorage`/static data; default `paymentProvider` is `mock`.
- `Script/PaymentProvider.js` (`PaymentService`, `MockPaymentProvider`) is **not referenced by any HTML**.
- `supabase/migrations/0001_init.sql`, `0002_seed.sql`, and `0003_payment_attempts.sql` define tables, RPCs, triggers, RLS, and payment status/uniqueness guards, but are applied manually (Supabase SQL editor or `supabase db push`); the app does not run them.
- `supabase/functions/payment-create`, `payment-simulate`, and `payment-webhook` are deployed manually and use only server-side `service_role`. `payment-simulate` and the mock adapter are sandbox-only.
- If wiring `PaymentProvider.js`, load it after `config.js` -> `SupabaseClient.js` and before consumers, and keep only the public anon key client-side (never `service_role`). `supabase/PAYMENTS.md` documents env vars and verification; `supabase/AUTH.md` documents session/public-session behavior and auth limits.
- Google login uses `AuthModel.loginWithGoogle()`: with Supabase configured it checks the provider setting and reports when Google is disabled; without Supabase it keeps the simulated email prompt. `MickaBackend.signInWithGoogle()` remains an OAuth scaffold.

## State and business rules

- localStorage keys: `mickastore_users`, `mickastore_current_user`, `mickastore_user`, `mickastore_cart`, `mickastore_orders`, `mickastore_game_accounts`, `mickastore_transactions`, `mickastore_notifications`, `mickastore_sms_log`, `mickastore_audit_log`, `mickastore_admin_session`, `mickastore_mock_payments`, `theme`.
- `GameModel.init()` seeds 3 static games; `hydrateBackendCatalog()` replaces them from Supabase `games`/`products` when available, otherwise the static catalog stays active.
- `AuthModel.init()` seeds the local fallback admin `admin@mickastore.mg` / `admin123` when no local admin exists. Admin login is always local: `AdminAuthModel` checks `AuthModel.users` for `role === "admin"`, so this seeded admin stays usable even when Supabase is configured. Sessions last 60 minutes.
- `AccountStoreModel.load()` seeds 5 demo accounts whenever the accounts key is absent or empty. Clearing localStorage resets demo data.
- Account statuses: `en_attente` -> `en_ligne`/`rejete`; a reservation is `reserve` for `RESERVATION_MINUTES = 15`; admin validation sets `vendu`. `ReservationTicker` and checkout release expired reservations.
- Top-up items are paid immediately from `UserModel.balanceAr` (with a `MickaDialog` recharge flow); account items go through `checkout.html` and manual admin validation. Checkout ignores non-account cart items.
- Player UID/nickname profiles are persisted in `mickastore_user` and, when Supabase is configured, synced to `player_profiles` by `UserModel.hydrateBackendPlayerProfiles()` / `persistBackendPlayerProfile()`.
- Payment operator numbers/holders and the support phone are hardcoded in `Script/StoreModel.js` (`PAYMENT_OPERATORS`, `ADMIN_SMS_PHONE`).
- `MarketNotifications` (in `StoreModel.js`) is the single source for payment/seller notifications and simulated SMS. Reuse it instead of duplicating notification logic in `Checkout.js`/`Admin.js`.
- `TransactionStoreModel.createMany()` writes all transactions in one save and throws on quota failure; `Checkout.js` catches it and keeps the form usable. Preserve this behavior.

## Conventions and gotchas

- UI copy is French; keep user-facing text French and prices in Ar.
- Styling is inline Tailwind utilities plus custom rules in `Css/Styles.css`; custom colors are `instagram.*`; dark mode is the `dark` class on `<html>`, persisted under `theme`.
- Escape user text before `innerHTML` with `escapeHtml` from `StoreModel.js` (or local `esc`/`checkoutEscape`/`adminEscape` helpers). Account titles/descriptions/seller names and notification text are user-controlled and were historically a stored-XSS vector.
- Proof images and payment screenshots are base64 data URLs written to localStorage; `Storage.save` can fail silently, so use the checked `TransactionStoreModel.createMany` path for transactions.

# Mobile Frontend Guidelines (`mobile/`)

> Production mobile web app for `sub2api` following the v2 **Warm Sunrise** design system (`design/tokens.css`, `design/design-system.md`, `design/motion.md`, `design/index.html`).

---

## 1. Tech Stack & Scaffold Reference

- **Scaffold Reference**: [`vue-zone/vue3-vant-mobile`](https://github.com/vue-zone/vue3-vant-mobile) (Vue 3 + TypeScript + Vite + Vant 4 + Pinia + Vue Router + Axios).
- **Isolation**: Lives in `/mobile` independently from desktop `/frontend`.
- **Dev Proxy**: Vite proxies `/api` and `/v1` to `process.env.VITE_API_TARGET || 'http://127.0.0.1:18080'`.
- **UI Layer**: Vant 4 components (`Popup`, `SwipeCell`, `PullRefresh`, `Skeleton`, `Dialog`, `Switch`, etc.) styled over `--ac-*` CSS variables and custom Warm Sunrise components.

---

## 2. Design Tokens (`src/styles/tokens.css`)

- Prefix: `--ac-*` (parallel to desktop tokens, zero collision).
- **Warm Cream Light Canvas**: `--ac-bg: #FFF8F3`, `--ac-surface: #FFFFFF`, `--ac-border: #F2E4DA`, `--ac-text: #2C1F1A`.
- **Three Signature Accents**:
  - Coral Orange `--ac-coral: #F97352` (default `--ac-primary`, primary CTA)
  - Sakura Pink `--ac-pink: #F26B94` (redeem, bonus badges, token accents)
  - Sky Blue `--ac-blue: #459BF5` (API keys, trends, connect hub)
  - Honey Gold `--ac-accent: #E68416` (balance & payout numbers)
  - Mint Green `--ac-success: #2EB886` (healthy status lamp, income)
- **Theme Switching**:
  - Accent preset via `document.documentElement.dataset.accent = 'coral' | 'pink' | 'blue'`
  - Cozy Warm Dark mode via `document.documentElement.classList.toggle('dark')` (`#1D1718` canvas, `#271F21` cards)
- **Ergonomics**:
  - Minimum touch target `44×44px`
  - All `<input>` / `<select>` font-size `16px` (prevents iOS Safari auto-zoom)
  - Safe-area insets: `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`

---

## 3. Interaction & Motion Rules

1. **Durations & Easings**: Default `150ms` (`--ac-dur-fast`) / `250ms` (`--ac-dur-base`) with `cubic-bezier(0.2, 0, 0, 1)`. Bottom sheets use `--ac-ease-sheet: cubic-bezier(0.32, 0.72, 0, 1)`.
2. **Spring Whitelist (ONLY 2 places)**: `cubic-bezier(0.34, 1.56, 0.64, 1)` is restricted to (a) `.press` release rebound (`scale(0.97)` → `1`) and (b) redeem success checkmark badge pop-in.
3. **Zero Hover Dependency**: All interactive elements use `.press` tactile press feedback + optional `navigator.vibrate(10)` haptic feedback.
4. **Numeric Count-Up**: Balance and summary KPIs animate with `easeOutCubic` (`tabular-nums`), bypassed under `prefers-reduced-motion: reduce`.
5. **Breathing Status Lamps**: `ok` (`2.4s`), `warn` (`1.2s`), `dead` (`3.6s`). Disabled to static dot under `prefers-reduced-motion: reduce`.
6. **Redeem 3-State Flow**: Input → Validating spinner → Spring checkmark + 32-particle macaron confetti (cleaned up within `1.7s`, skipped under `prefers-reduced-motion: reduce`).
7. **Isomorphic Skeletons**: Loading states render content-shaped skeleton cards matching real layout geometry.

---

## 4. Product Scope Guardrails

- **Login (`/login`)**: Email, password, Forgot Password sheet, WeChat and Google OAuth. Only show Google when public settings enable it. Keep the top gradient hero card, Passkey, LinuxDo and GitHub off the page.
- **Register (`/register`)**: Username + Email + 6-digit Email Verification Code (60s countdown) + Password. Do NOT add top gradient hero card or invite/referral code input.
- **Keys (`/keys`)**: Search, status filter chips, left-swipe actions (`测连通 / 编辑 / 停用·启用 / 删除`), copy with checkmark pulse + toast, create/edit Bottom Sheet, and **Model Connectivity Test Sheet** supporting OpenAI (`/v1/chat/completions`) and Anthropic (`/v1/messages`) with latency badge feedback written back onto the key card.
- **Profile (`/profile`)**: User card, theme preset & dark mode switcher, Connect Hub one-click config copy, balance alert toggle, change password sheet, logout. Do NOT add affiliate/referral/invite rebate cards.

---

## 5. API Client Conventions (`src/api/`)

- Axios client (`src/api/client.ts`) targets `import.meta.env.VITE_API_BASE_URL || '/api/v1'`.
- Automatically attaches:
  - `Authorization: Bearer <auth_token>` (from `localStorage`)
  - `X-User-UI-Request: 1` on user-facing paths
  - `Accept-Language: zh-CN`
  - `timezone=<IANA timezone>` query param on GET requests
- Unwraps `{ code: 0, message, data }` envelope; non-zero `code` rejects with structured error and triggers user-friendly Chinese toast.
- On `401`, refreshes via `POST /api/v1/auth/refresh` (with in-flight deduplication); on refresh failure clears auth tokens and redirects to `/login`.
- Gateway connectivity probes (`src/api/gateway.ts`) call `POST /v1/chat/completions` (`Authorization: Bearer <api_key>`) and `POST /v1/messages` (`x-api-key: <api_key>`, `anthropic-version: 2023-06-01`) directly.


## Google sign-in and API key checks

- **Scope** — Mobile Google login shares the existing backend with Web. Its setting is independent of registration, mail verification and WeChat.
- **Endpoints** — Use `POST /api/v1/auth/oauth/google/start?redirect=...` and handle `/auth/oauth/callback`. First login exchanges the browser cookie via `POST /api/v1/auth/oauth/pending/exchange` and submits the independent password via `POST /api/v1/auth/oauth/google/complete-registration`.
- **Contract** — Store the destination in the originating tab. Send only a callback path with a random flow ID as the redirect. Check the echo for both pending and returning users, remove the URL fragment before routing, and confirm the user profile before persisting tokens. The OAuth client secret lives on the server.
- **Validation** — Require an unexpired matching flow, a trusted authorization URL and an internal destination. Clear failed flows and present a retry action. Require the invitation code only when requested by the server. If registration is closed, existing accounts may still sign in.
- **Examples** — A login from `/keys` returns to `/keys`. An unsolicited callback, a foreign redirect or a stale pending session must never replace an existing login.
- **Regression checks** — Run `node --test test/*.test.mjs` from `mobile/`. Check hidden and enabled Google entry, cancellation, first registration and repeat login at 390 × 844. When Web shares the backend, verify that both callback URLs resolve to the originating UI. See `mobile/README.md` for localhost routing.
- **Common mistakes** — Vue number inputs yield numbers or an empty string. Validate as numbers before sending a key quota or validity period. For OpenCode Go test Chat Completions with `glm-5.3` and Messages with `minimax-m3` when the account allows them. Require a visible text reply. HTTP 200 with an error body, reasoning only or empty content is a failed connectivity test.

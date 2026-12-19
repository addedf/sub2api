# Sub2API Mobile Web App (`mobile/`)

Production-ready mobile H5 web application for `sub2api`, built with **Vue 3 + TypeScript + Vite + Vant 4 + Pinia + Vue Router** (scaffold conventions referencing [`vue-zone/vue3-vant-mobile`](https://github.com/vue-zone/vue3-vant-mobile)).

Designed strictly around the **Warm Sunrise v2** visual & motion system (`../design/tokens.css`, `../design/design-system.md`, `../design/motion.md`, `../design/index.html`).

## Features

- **Warm Sunrise Visual System**: Warm cream canvas (`#FFF8F3`), crisp white cards (`#FFFFFF`), switchable primary accent presets (**珊瑚暖橙** / **樱花蜜粉** / **晴空微风蓝**), and cozy warm cocoa dark mode (`.dark`).
- **Tactile Mobile Interactions**: `scale(0.97)` press-rebound with spring release, tabular-nums count-up KPIs, 3-state breathing status lamps, swipe-left key card actions, copy haptic pulse + top-centered Toast, 3-state redeem flow with 32-particle macaron confetti, isomorphic skeletons, and full `prefers-reduced-motion` support.
- **Complete 7-View User Journey**:
  - **Login (`/login`)**: Email + Password, 2FA TOTP support, Forgot Password sheet, WeChat OAuth and optional Google sign-in.
  - **Register (`/register`)**: Nickname, Email, 6-digit email verification code (60s countdown), Password.
  - **Home (`/home`)**: Animated balance card, 2×2 daily overview KPIs, interactive 7-day call trend bar chart, quick redeem & shortcut tiles, and live announcements.
  - **Keys (`/keys`)**: Search, status filter chips, swipe-left actions (`测连通 / 编辑 / 停用·启用 / 删除`), create/edit sheet, and **Model Connectivity Test Sheet** supporting both OpenAI (`/v1/chat/completions`) and Anthropic (`/v1/messages`) protocols with multi-model batch probing and latency badge write-back.
  - **Usage (`/usage`)**: Period switching (`今日 / 近 7 天 / 近 30 天`), cache/input/output token composition bar, model cost breakdown, and recent request logs.
  - **Billing (`/billing`)**: Balance trend SVG chart, period summaries, CSV export, 3-state Redeem Code flow + history, and online recharge orders.
  - **Profile (`/profile`)**: User card & nickname edit, theme color preset & dark mode switcher, Connect Hub one-click config copy, balance low alert toggle, change password sheet, and logout.

## Quick Start

### 1. Install dependencies

```bash
cd mobile
pnpm install
# or: npm install
```

### 2. Configure backend target

By default, Vite proxies `/api` and `/v1` to `http://127.0.0.1:18080` (matching `../local-run/start.sh`).
To point to another `sub2api` instance:

```bash
VITE_API_TARGET=http://127.0.0.1:18080 pnpm dev
```

Or copy `.env.example` to `.env.local` and adjust `VITE_API_TARGET` / `VITE_API_BASE_URL`.

### 3. Run development server

```bash
pnpm dev
# App runs at http://localhost:5174
```

### 4. Type check & production build

```bash
pnpm typecheck
pnpm build
```


## Google sign-in

Use an OAuth **Web application** client with the basic `openid email profile` scopes. Configure credentials only on the server. Keep the application in Testing for local use and add the intended test account. Mobile loads `google_oauth_enabled` from public settings.

For Web and mobile on a shared local backend, run both servers and use the hostname `localhost` consistently. The ports share OAuth cookies. Register the first URL in Google Cloud and configure both URLs in Sub2API.

| Setting | Local value |
| --- | --- |
| `google_oauth_redirect_url` | `http://localhost:5174/api/v1/auth/oauth/google/callback` |
| `google_oauth_frontend_redirect_url` | `http://localhost:18080/auth/oauth/callback` |

Start at [mobile login](http://localhost:5174/login) or [Web login](http://localhost:18080/login). Vite proxies the Google callback to the backend and routes the returned redirect to the mobile page only for a mobile flow. The backend validates Google state. Mobile validates the echoed flow ID. Keep Vite running during local Web login as well.

For a mobile-only deployment, use the backend Google callback on the same hostname and set the frontend callback to the mobile origin plus `/auth/oauth/callback`. For a shared production deployment, configure the reverse proxy to distinguish the two frontends. The Vite proxy runs only during development. Never use a request parameter to choose the destination host.

New accounts require registration to be enabled during signup. Existing users can sign in with registration closed. Google confirms the email address directly. SMTP is only needed for separate email workflows.

# Sub2API Mobile Web App (`mobile/`)

Production-ready mobile H5 web application for `sub2api`, built with **Vue 3 + TypeScript + Vite + Vant 4 + Pinia + Vue Router** (scaffold conventions referencing [`vue-zone/vue3-vant-mobile`](https://github.com/vue-zone/vue3-vant-mobile)).

Designed strictly around the **Warm Sunrise v2** visual & motion system (`../design/tokens.css`, `../design/design-system.md`, `../design/motion.md`, `../design/index.html`).

## Features

- **Warm Sunrise Visual System**: Warm cream canvas (`#FFF8F3`), crisp white cards (`#FFFFFF`), switchable primary accent presets (**珊瑚暖橙** / **樱花蜜粉** / **晴空微风蓝**), and cozy warm cocoa dark mode (`.dark`).
- **Tactile Mobile Interactions**: `scale(0.97)` press-rebound with spring release, tabular-nums count-up KPIs, 3-state breathing status lamps, swipe-left key card actions, copy haptic pulse + top-centered Toast, 3-state redeem flow with 32-particle macaron confetti, isomorphic skeletons, and full `prefers-reduced-motion` support.
- **Complete 7-View User Journey**:
  - **Login (`/login`)**: Email + Password, 2FA TOTP support, Forgot Password sheet, and WeChat OAuth.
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

# PC customer preview verification

2026-12-20 · feat/mobile-ui · based on `2f91cc6` · pre-release checks passed

## Implementation boundary

- The user chose [geekMus Simple Theme](https://github.com/geekMus/sub2api-web-simple-theme) after reviewing the screenshot gallery. The PC layouts use the project's existing mobile color direction and retain site branding and visitor theme choices.
- `App.vue` and `useSimpleDesktop.ts` share the desktop decision across Vue components and overlays attached to the document body. The threshold is 1024 CSS pixels. Admin and observer accounts, management routes, setup and custom home content are excluded.
- The dashboard retains the local platform usage and quota data. Payment, registration, third-party login and customer features continue to depend on local settings. The reference site's example announcements, community details and service status data are absent.
- The independent mobile app, admin-specific pages, backend, dependencies and lockfile have no tracked changes. No embedded backend resources were replaced.

## Local checks

| Check | Outcome |
| --- | --- |
| Vitest 2.1.9, full frontend suite | 718 files passed, 7,548 tests passed, 53 skipped, zero failed. Includes i18n, administration, role changes, viewport changes, theme cleanup, dashboard accounting, customer auth and business views. |
| vue-tsc 2.2.12, no emit | Passed |
| ESLint 8.57.1, entire frontend | Zero errors. One existing unused variable warning in the untouched admin test `OAuthAPIKeyDispositionCard.spec.ts` at line 62. |
| Vite 5.4.21 production build | Passed with 2,018 transformed modules. Warnings concerned large chunks, existing Browserslist data and Node DEP0190. Output stayed outside the repository. |
| Git and Trellis | Whitespace check and task context validation passed. Admin-specific files, backend, mobile and package manifests were unchanged. |

From `frontend/`, the checks used the already linked tools. Use an unused temporary output path. Vite's default output is the backend's embedded asset directory.

```sh
export PATH="$PWD/node_modules/.bin:$PATH"
export NODE_OPTIONS=--max-old-space-size=8192
./node_modules/.bin/eslint . --ext .vue,.js,.jsx,.cjs,.mjs,.ts,.tsx,.cts,.mts
./node_modules/.bin/vue-tsc --noEmit
./node_modules/.bin/vitest run --maxWorkers=5 --minWorkers=1
./node_modules/.bin/vite build --outDir "$(mktemp -d)/dist"
```

## Browser checks

- Desktop checks covered 1024, 1280, 1440 and 1920 pixel widths. The inspected pages had no document-level horizontal overflow. Checked the previous narrow layouts at 390 and 1023 pixels. A 658-pixel preview frame also showed the scaled PC layout.
- Exercised home, login, registration and password recovery navigation. Signed in and out using isolated populated and empty accounts. Checked balances, cost precision, empty charts, recent usage, API key empty state, sidebar collapse, light/dark themes, date picker and usage granularity.
- Switched between API key cards and table and cancelled creation. Checked the model catalog views, channels, usage, billing and redemption, profile, subscriptions, application grants, security records, video tasks and connection guide. Added tests for per-model multipliers and filtering a channel with multiple groups.
- Corrected wrapping of the Chinese initials in the avatar, duplicate billing headings, usage chart spacing and missing demo responses. Rechecked a single billing heading and empty states for grants and video tasks.

## Live authentication checks

- Used the same user-owned Gmail address in two separate local environments. All Web checks used the tested PC build. The demo fixture was excluded from these checks.
- Registration ran on an isolated Sub2API 2.30.1 backend, separate PostgreSQL database and temporary Redis process. The local SMTP relay accepted only the intended recipient. The generated verification email was delivered through Gmail and the code was retrieved from the actual inbox. Registration reached the dashboard, the expected email appeared on the profile, and logout, password login and a second logout passed. The test database and mail queue were removed.
- The Google test used Chrome with the existing linked Google account, basic login scopes and registration disabled. The configured local mobile proxy forwarded the Google callback to the original backend. A temporary frontend return URL pointed at the PC build. The browser reached the dashboard and loaded the matching profile after refresh. Logout succeeded. The frontend return URL was restored and one original user and one administrator remained.
- No payment, permanent mail configuration, new OAuth client, public signup change or live admin agreement acceptance was part of these checks. Public deployment is limited to replacing the embedded Web build and retaining existing configuration.

## Tooling

Use the already available frontend tools directly. Earlier automatic pnpm 12.4.2 dependency checks triggered downloads. Before the user explicitly extended the restriction to cached restores, pnpm 10.28.2 relinked the locked dependencies offline with scripts disabled. No dependency or manifest change is part of this feature.

The user authorized commit, push and deployment after the above authentication checks passed. Payment is excluded.

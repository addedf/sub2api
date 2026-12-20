# Frontend Development Guidelines

> Best practices for frontend development in this project.

---

## Overview

This directory contains guidelines for frontend development. Fill in each file with your project's specific conventions.

---

## Guidelines Index

| Guide | Description | Status |
|-------|-------------|--------|
| [Mobile Guidelines](./mobile-guidelines.md) | Warm Sunrise mobile H5 design tokens, motion rules, scope guardrails, and API client conventions | Done |
| [Directory Structure](./directory-structure.md) | Module organization and file layout | To fill |
| [Component Guidelines](./component-guidelines.md) | Component patterns, props, composition | To fill |
| [Hook Guidelines](./hook-guidelines.md) | Custom hooks, data fetching patterns | To fill |
| [State Management](./state-management.md) | Local state, global state, server state | To fill |
| [Quality Guidelines](./quality-guidelines.md) | Code standards, forbidden patterns | To fill |
| [Type Safety](./type-safety.md) | Type patterns, validation | To fill |

---

## Desktop customer UI

`App.vue` uses `provideSimpleDesktop` to share the 1024px breakpoint and eligibility check. Read `useSimpleDesktop()` in shared components. Scope CSS to `body.simple-desktop` so menus teleported to the body match the layout. Leave admin and observer roles, setup routes, custom home content and narrower screens on their existing layouts. Explicit site colors and visitor presets take priority over the desktop defaults.

Check the breakpoint in both directions and run `src/composables/__tests__/useSimpleDesktop.spec.ts` after changing the shared shell. Keep account data, feature flags and permissions independent of the presentation mode.

## How to Fill These Guidelines

For each guideline file:

1. Document your project's **actual conventions** (not ideals)
2. Include **code examples** from your codebase
3. List **forbidden patterns** and why
4. Add **common mistakes** your team has made

The goal is to help AI assistants and new team members understand how YOUR project works.

---

**Language**: All documentation should be written in **English**.

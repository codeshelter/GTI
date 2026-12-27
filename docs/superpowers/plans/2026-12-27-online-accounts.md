# Online Accounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Provider sign-in and server-side saves on a self-hosted PocketBase that also serves the game.
**Architecture:** PocketBase serves `index.html`, holds a `saves` collection guarded by rules, and a small hook file.
`src/account.js` syncs the signed-in player's local profile with it.
**Tech Stack:** PocketBase 0.40.6, `pocketbase` JS SDK 0.29.0, `node:test`, Playwright.
**Spec:** docs/superpowers/specs/2026-12-27-online-accounts-design.md

## Global Constraints
- No server address, client id or secret in the repository.
- Accounts appear only when the page has `<meta name="nk-accounts">` (added by `setup.sh`).
- Server data is passed through `sanitize()` before it reaches the game.

## Review Focus
- Signed in on two devices: the older one must not silently overwrite the server.
- Server unreachable or login expired: the game still plays and saves locally.
- Shared computer: the next person must not get the previous account's progress.
- Superuser endpoints reached through the tunnel, by any spelling of the collection name.
- Popup blocked or closed: a message, and the button works again.

### Task 1: Server rules and hooks
**Files:** create `server/pb_migrations/1790000000_accounts.js`, `server/pb_hooks/main.pb.js`, `test/server.test.mjs`, `test/pb.mjs`
**Produces:** collection `saves {owner, data: json, rev: number}`; `test/pb.mjs` exports `startServer({pub}) -> {url, admin, stop, mock}`.
- [ ] Failing tests: own save only; `rev` must increase; owner cannot change; no password sign-up; no cross-provider
  takeover by email; superuser login and token refused with `Cf-Connecting-Ip`; delete account removes the save.
- [ ] Implement, run `node --test test/server.test.mjs`, commit.

### Task 2: Game client
**Files:** create `src/account.js`, `test/e2e.mjs`; modify `src/users.js`, `src/game.js`, `src/template.html`
**Consumes:** Task 1's collection and `startServer`.
**Produces:** `createAccount({users, host, before})`; on `users`: `account(uid)`, `adopt(uid, name, save, rev)`,
`synced(uid, rev, at)`, `detach(uid, keep)`.
- [ ] Failing browser test: sign in, progress uploads, second browser gets it, stale device yields, sign out, delete,
  no account panel and no requests without the meta tag.
- [ ] Implement, run `node test/e2e.mjs`, commit.

### Task 3: Install script and guide
**Files:** create `server/setup.sh`, `server/pb_public/privacy.html`, `server/README.md`; modify `README.md`
- [ ] Run the script here into a scratch folder, then the server test against what it installed; run it twice (update keeps data).
- [ ] Commit.

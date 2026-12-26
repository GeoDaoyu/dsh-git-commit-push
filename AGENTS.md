# AGENTS.md

This is a DSH 0.3.x Web plugin. It adds a "Commit & push" menu to the composer; each action sends a fixed instruction into the current session and leaves the draft, mentions, and attachments untouched. The browser source is split under `src/client`; `scripts/build.mjs` (esbuild, a dev dependency only) bundles it into the single `client.js` the DSH loader serves. Unit tests use node:test.

For the user-facing contract and limits, read [README.md](README.md) and [README.en.md](README.en.md). If behavior changes, update both.

## Constraints

- Host half `index.js` is intentionally an empty Cordis plugin: no service, no state, no `inject`.
- Browser source entry `src/client/index.jsx` builds to `client.js`, which is loaded by `window.__ModuleLoader__.load` and registers only the public `conversation.input.left` slot. It uses `ctx.slots`, `ctx.locale`, and `ctx.sessions.binding(sessionId).session.prompt(..., 'queue')`; keep sending on that normal session path.
- Edit `src/client`, never the generated `client.js`. Run `npm run build` after source changes and keep the regenerated bundle with the change.
- The fixed instructions live in `ACTIONS`. Each says to commit only changes made in this session and forbids `git add -A`, `git add .`, and `git commit -a`; preserve that guarantee when editing or adding actions.
- The plugin never runs git and does not know which files belong to a session. It sends text; the agent chooses the staging scope. Do not present it as true isolation.
- Keep the entry hidden for a `blank` session, keep the 600 ms send cooldown, and preserve the keyboard and ARIA menu behavior, the trigger's 28px height, and the label collapse at the narrow-composer breakpoint. The menu keeps the native Menu Tab semantics: Tab activates the focused row, Shift+Tab closes and returns focus, and Tab on the trigger enters the first row. Style with the host `--dsw-*` tokens.

An action id is also its translation key: adding one means adding its label and `.hint` text in both the `zh` and `en` dictionaries in `src/client/messages.js`, plus the README tables. Update `files` in `package.json` for a new shipped file, and the `dsh.client.inject` manifest entries if the browser half gains a client-service dependency.

## Verify

```bash
npm run build
npm test
npm run check
```

`npm run check` runs `node --check` on `index.js` and the generated `client.js`. With the plugin linked into DSH Web, reload the page and check an existing session: the trigger and three actions appear, each sends its prompt into the queue with the composer draft, mentions, and attachments unchanged, and mouse plus keyboard controls work. Confirm the entry is absent in a new empty session and the label collapses in a narrow composer. When README and source disagree, fix the README.

## Commits

Follow the repo history: Conventional Commits with an English subject (`feat:`, `fix:`, `chore:`). Leave `package.json`'s version alone for ordinary changes. A release bumps `version`, commits `chore: release x.y.z`, and tags `vX.Y.Z`.

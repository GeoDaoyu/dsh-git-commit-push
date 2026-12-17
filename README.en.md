# dsh-git-commit-push

One git glyph and a "Commit & push" label in the composer tool row. Clicking it opens a panel with the three commit workflows:

| Action | Message it sends | When |
|---|---|---|
| Commit | `commit only the changes made in this session in one commit; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a` | Small task: one commit for all current changes |
| Split commit | `split only the changes made in this session into logical commits; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a` | Big task: several logical commits |
| Push | `commit only the changes made in this session (if any), then push; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a` | Commit anything pending, then push |

Small commits keep review and revert easy; run `push` when the work is done. Each action is one line in the panel and one click.

`push` does not care about repository state: when changes are still uncommitted the agent commits them first, otherwise it pushes as-is.

## Install

Use **Plugins** > **Add plugin** and search for `dsh-git-commit-push`, or:

```bash
dsh plugin --profile web add dsh-git-commit-push
```

Refresh the page after installing. The glyph and its label appear at the left of the composer tool row, after the permission and Plan chips.

## Use

- Clicking the entry opens the panel; clicking it again, clicking outside, or pressing Escape closes it. Opening moves focus to the first action.
- With keyboard focus, Enter or Space opens the panel; ArrowDown and ArrowUp also open it and focus the first or last action. Arrow keys move inside the panel, Enter runs, Escape closes and returns focus to the entry.
- An action sends its instruction straight into the current conversation, without going through the composer: whatever you are typing, its references and attachments, and any message already being sent all stay untouched.
- If sending fails, the panel stays open and shows the reason so you can retry.
- A click while the agent is working queues the message behind the current turn.
- The entry is hidden in a new, empty conversation, where there is nothing to commit yet.
- In a narrow composer the label collapses and only the glyph remains.

## Change the instruction

Edit `ACTIONS` at the top of `client.js`:

```js
const ACTIONS = [
  { id: 'commit', prompt: 'commit only the changes made in this session in one commit; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
  { id: 'split', prompt: 'split only the changes made in this session into logical commits; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
  { id: 'push', prompt: 'commit only the changes made in this session (if any), then push; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
]
```

`id` keys the label and hint in the `zh` / `en` dictionaries; `prompt` is the text sent to the agent. Panel width is `PANEL_WIDTH`.

## Limits

- Every action is a real message and costs a model turn. The plugin does not inspect the repository: it cannot tell whether there is anything to commit or push.
- The plugin never runs git itself. The commit message, the staging scope, and the pushed branch are the agent's decision from the current context.
- Requires DSH 0.3.0-rc.2 or later within 0.3.x.
- Web only, in the composer tool row.

## Layout

```
index.js         Host half: empty apply, registers no service
client.js        Browser half: registers the glyph, label, and panel on conversation.input.left
cordis.patch.yml Inserts one plugin row
locale/{zh,en}.json  Plugin Manager title and description
```

## License

MIT

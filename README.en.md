# dsh-git-commit-push

One git glyph in the composer tool row. Hovering it opens a panel with the three commit workflows:

| Action | Message it sends | When |
|---|---|---|
| Commit | `commit (one commit)` | Small task: one commit for all current changes |
| Split commit | `commit (split into multiple commits)` | Big task: several logical commits |
| Push | `push` | Commit anything pending, then push |

Small commits keep review and revert easy; run `push` when the work is done. Each action is one line in the panel and one click.

`push` does not care about repository state: when changes are still uncommitted the agent commits them first, otherwise it pushes as-is.

## Install

Use **Plugins** > **Add plugin** and search for `dsh-git-commit-push`, or:

```bash
dsh plugin --profile web add dsh-git-commit-push
```

Refresh the page after installing. The glyph appears at the left of the composer tool row, after the permission and Plan chips.

## Use

- Hovering the glyph for 220ms opens the panel; leaving the glyph and the panel for 180ms closes it, and crossing from the glyph into the panel does not close it.
- Clicking the glyph also opens it (touch screens have no hover); with keyboard focus, Enter or ArrowDown opens it, arrow keys move, Enter runs, Escape closes and returns focus to the glyph.
- An action sends its phrase straight into the current conversation, without going through the composer: whatever you are typing, its references and attachments, and any message already being sent all stay untouched.
- A click while the agent is working queues the message behind the current turn.
- The glyph is hidden in a new, empty conversation, where there is nothing to commit yet.

## Change the instruction

Edit `ACTIONS` at the top of `client.js`:

```js
const ACTIONS = [
  { id: 'commit', prompt: 'commit (one commit)' },
  { id: 'split', prompt: 'commit (split into multiple commits)' },
  { id: 'push', prompt: 'push' },
]
```

`id` keys the label and hint in the `zh` / `en` dictionaries; `prompt` is the text sent to the agent. Panel width is `PANEL_WIDTH`.

## Limits

- Every click is a real message and costs a model turn. The plugin does not inspect the repository: it cannot tell whether there is anything to commit or push.
- The plugin never runs git itself. The commit message, the staging scope, and the pushed branch are the agent's decision from the current context.
- Requires DSH 0.3.0-rc.2 or later within 0.3.x.
- Web only, in the composer tool row.

## Layout

```
index.js         Host half: empty apply, registers no service
client.js        Browser half: registers the glyph and panel on conversation.input.left
cordis.patch.yml Inserts one plugin row
locale/{zh,en}.json  Plugin Manager title and description
```

## License

MIT

# dsh-git-commit

Two buttons in the composer tool row: **Commit** and **Commit & push**. One click sends `commit` or `commit & push` to the agent as an ordinary message — the same path as typing the phrase and pressing Enter, without reaching for the input method.

Commit in small steps so each one is easy to review and easy to revert; run `commit & push` when the work is done. Both verbs are used every day, so each one earns a button.

## Install

```bash
# with dsh on the PATH
dsh plugin install-bundle /path/to/dsh-git-commit
```

Or use **Plugins** > **Add plugin** in the DSH Web app and pick this directory. After installation the buttons appear at the left of the composer tool row, after the permission and Plan chips.

## Use

| Button | Message it sends |
|---|---|
| Commit | `commit` |
| Commit & push | `commit & push` |

- Both buttons are disabled while the composer holds text or an attachment: the plugin never rewrites a draft you are writing, and never sends your attachments along with the phrase. Clear the composer and they re-enable.
- A click while the agent is working queues the message behind the current turn.
- The buttons are hidden in a new, empty conversation, where there is nothing to commit yet.

## Change the instruction

Edit the two lines at the top of `client.js`:

```js
const COMMIT = 'commit'
const COMMIT_PUSH = 'commit & push'
```

Labels and layout live in `CommitActions` and `STYLES` in the same file; the copy is in its `zh` / `en` dictionaries.

## Limits

- Every click is a real message and costs a model turn. The plugin does not inspect the repository: it cannot tell whether there is anything to commit or push.
- The plugin never runs git itself. The commit message, the staging scope, and the pushed branch are the agent's decision from the current context.
- Web only, in the composer tool row.

## Layout

```
index.js         Host half: empty apply, registers no service
client.js        Browser half: registers the two buttons on conversation.input.left
cordis.patch.yml Inserts one plugin row
locale/{zh,en}.json  Plugin Manager title and description
```

## License

MIT

/**
 * dsh-git-commit — browser half.
 *
 * Two buttons in the composer tool row send the two ritual git phrases of a
 * stepwise workflow: "commit" after every reviewable step, and "commit & push"
 * once the work is finished. A click writes the phrase into the draft and
 * submits it through the public `inputActions` face, so the message takes the
 * ordinary send path — it queues behind a running turn, clears the draft, and
 * records a normal user message. No Host state, no new Session events, and no
 * model turn is spent registering anything.
 *
 * The buttons are contextual only in the cheap sense: they hide on a new
 * empty conversation (nothing has been staged yet) and disable while a
 * submission is in flight. A non-empty draft is preserved and sent above the
 * phrase instead of being replaced.
 *
 * Placement follows the public slot contract only:
 *   - `conversation.input.left`  composer tool row, after the mode chips
 */
window.__ModuleLoader__.load({
  id: 'dsh-git-commit',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NAME = 'dsh-git-commit'
    const NS = 'gitCommit'
    const STYLE_TAG_ID = `${NAME}/styles.css`

    /* ---------------------------------------------------------------- text */

    /* The exact text each button sends. Change these two lines to change the
       instruction; nothing else in the plugin depends on the wording. */
    const COMMIT = 'commit'
    const COMMIT_PUSH = 'commit & push'

    const zh = {
      group: '提交动作',
      commit: '提交',
      commitPush: '提交并推送',
      'commit.tooltip': '发送「commit」：让 agent 提交当前改动',
      'commitPush.tooltip': '发送「commit & push」：让 agent 提交并推送',
      'busy.tooltip': '正在发送，等这条消息落地',
    }

    const en = {
      group: 'Commit actions',
      commit: 'Commit',
      commitPush: 'Commit & push',
      'commit.tooltip': 'Send “commit” and let the agent commit the current changes',
      'commitPush.tooltip': 'Send “commit & push” and let the agent commit, then push',
      'busy.tooltip': 'A message is being sent, wait for it to land',
    }

    /* -------------------------------------------------------------- styles */

    /* One segmented pill in the tool row: the neutral selector fill of the
       attach control, split by a hairline. Ghost rows inherit the host theme,
       so the pair follows light/dark without a second palette. */
    const STYLES = `
.dgc-group {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: 28px;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-specific-selector);
  overflow: hidden;
}
.dgc-btn {
  display: inline-flex;
  align-items: center;
  height: 100%;
  padding: 0 9px;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}
.dgc-btn + .dgc-btn {
  box-shadow: inset 0.5px 0 0 var(--dsw-alias-border-l1);
}
@media (hover: hover) {
  .dgc-btn:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover-solid);
    color: var(--dsw-alias-label-primary);
  }
}
.dgc-btn:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
.dgc-btn:disabled {
  opacity: 0.5;
  cursor: default;
}
.dgc-group[data-empty] .dgc-btn { color: var(--dsw-alias-label-tertiary); }
`

    /* ----------------------------------------------------------- component */

    /**
     * The two buttons, rendered from standard Session slot props.
     * @param props - standard Session props plus the `gitCommit` copy.
     */
    function CommitActions({ t, inputActions, useSession, useInput }) {
      // A blank Session has no staged work yet; the ritual starts once the
      // conversation has a working directory and something happened in it.
      const blank = useSession(state => state.blank)
      const phase = useInput(state => state.phase)
      const draft = useInput(state => state.draft)

      if (blank === true || inputActions === undefined) return null

      const locked = phase !== 'plain'
      const hint = locked ? t('busy.tooltip') : undefined

      const send = (prompt) => {
        const kept = draft.trim()
        inputActions.setDraft(kept === '' ? prompt : `${kept}\n\n${prompt}`)
        inputActions.submit()
      }

      const button = (label, prompt, tooltip) => h('button', {
        type: 'button',
        className: 'dgc-btn',
        disabled: locked,
        title: hint ?? tooltip,
        // Keep the caret in the editor: a mouse press on a control must not
        // move focus out of the composer before the click lands.
        onMouseDown: (event) => { event.preventDefault() },
        onClick: () => { send(prompt) },
      }, label)

      return h('div', {
        className: 'dgc-group',
        role: 'group',
        'aria-label': t('group'),
      },
        button(t('commit'), COMMIT, t('commit.tooltip')),
        button(t('commitPush'), COMMIT_PUSH, t('commitPush.tooltip')))
    }

    /* --------------------------------------------------------------- plugin */

    function mountStyles() {
      if (typeof document === 'undefined') return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = NAME
      tag.dataset.pluginCss = STYLE_TAG_ID
      tag.textContent = STYLES
      document.head.appendChild(tag)
      return () => { tag.remove() }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => mountStyles(), `${NAME}: styles`)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), `${NAME}: dictionaries`)

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'git-commit',
          order: 50,
          locale: NS,
        }, CommitActions))
      },
    }
  },
})

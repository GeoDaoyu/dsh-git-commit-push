/**
 * dsh-git-commit — browser half.
 *
 * One git glyph in the composer tool row. Hovering it (or clicking it, or
 * pressing Enter on it) opens a small panel with the four commit workflows of
 * a stepwise task:
 *
 *   submit        commit (one commit)                  small task, one commit
 *   split submit  commit (split into multiple commits) big task, several commits
 *   push          push                                 already committed
 *   commit+push   commit & push                        commit, then push
 *
 * Every action writes its phrase into the draft and submits it through the
 * public `inputActions` face, so the message takes the ordinary send path — it
 * queues behind a running turn, clears the draft, and records a normal user
 * message. No Host state, no new Session events, and no model turn is spent
 * registering anything.
 *
 * The panel only acts on an empty composer: any text or attachment disables the
 * four items with a note, because `setDraft` replaces the whole draft
 * (flattening quote and reference chips) and a send would carry attachments
 * along. The plugin never rewrites a draft the user is working on.
 *
 * Placement follows the public slot contract only:
 *   - `conversation.input.left`  composer tool row, after the mode chips
 * Fixed overlays portal to the document body because the composer is their
 * containing block.
 */
window.__ModuleLoader__.load({
  id: 'dsh-git-commit',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const { useEffect, useLayoutEffect, useRef, useState } = React

    const NAME = 'dsh-git-commit'
    const NS = 'gitCommit'

    /* How long the pointer must rest on the glyph before the panel opens, and
       how long it may leave the glyph/panel before the panel closes. The delay
       keeps a pointer merely crossing the toolbar from popping the panel. */
    const OPEN_DELAY_MS = 220
    const CLOSE_DELAY_MS = 180

    /* A second click before the first message settles would send twice: the
       items re-enable as soon as the next-turn queue accepts the message,
       which can happen inside one double-click. */
    const COOLDOWN_MS = 600

    const PANEL_WIDTH = 236

    /* ------------------------------------------------------------ actions */

    /* The exact text each item sends. Change a prompt here to change the
       instruction; nothing else in the plugin depends on the wording. */
    const ACTIONS = [
      { id: 'commit', prompt: 'commit (one commit)' },
      { id: 'split', prompt: 'commit (split into multiple commits)' },
      { id: 'push', prompt: 'push' },
      { id: 'commitPush', prompt: 'commit & push' },
    ]

    const zh = {
      trigger: 'Git 动作',
      menu: 'Git 动作',
      commit: '提交',
      'commit.hint': '一次性提交当前全部改动',
      split: '拆分提交',
      'split.hint': '拆成多个逻辑 commit',
      push: '推送',
      'push.hint': '已经提交过，只推送',
      commitPush: '提交并推送',
      'commitPush.hint': '提交后再推送',
      busy: '正在发送，稍等',
      dirty: '输入框里有内容，先清空',
    }

    const en = {
      trigger: 'Git actions',
      menu: 'Git actions',
      commit: 'Commit',
      'commit.hint': 'One commit for all current changes',
      split: 'Split commit',
      'split.hint': 'Several logical commits',
      push: 'Push',
      'push.hint': 'Already committed, push only',
      commitPush: 'Commit & push',
      'commitPush.hint': 'Commit, then push',
      busy: 'A message is being sent',
      dirty: 'Clear the composer first',
    }

    /* -------------------------------------------------------------- styles */

    /* The glyph wears the same 28px square as the mode chips; the panel copies
       the host menu surface (same tokens as the schedule panel) so it follows
       light and dark without a second palette. The wrapper's 8px padding is the
       hover bridge between the glyph and the panel. */
    const STYLES = `
.dgc-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
@media (hover: hover) {
  .dgc-trigger:hover, .dgc-trigger[data-open] {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dgc-trigger:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dgc-panel-wrap {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
}
.dgc-panel {
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
  padding: 6px;
  border-radius: 14px;
  background: var(--dsw-specific-menu);
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
.dgc-note {
  padding: 4px 8px 6px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}
.dgc-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}
@media (hover: hover) {
  .dgc-item:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
}
.dgc-item:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
.dgc-item:disabled { opacity: 0.5; cursor: default; }
.dgc-item-label {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}
.dgc-item-hint {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}
`

    /* ----------------------------------------------------------- component */

    /** The commit graph mark: one node on a line, the shape git draws for a commit. */
    function CommitGlyph() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M8 1.8v3.4M8 10.8v3.4',
          stroke: 'currentColor',
          'stroke-width': 1.7,
          'stroke-linecap': 'round',
        }),
        h('circle', {
          cx: 8,
          cy: 8,
          r: 2.6,
          stroke: 'currentColor',
          'stroke-width': 1.7,
        }))
    }

    /**
     * The glyph plus its hover panel, rendered from standard Session slot props.
     * @param props - standard Session props plus the `gitCommit` copy.
     */
    function CommitMenu({ t, inputActions, useSession, useInput }) {
      // A blank Session has no staged work yet; the ritual starts once the
      // conversation has a working directory and something happened in it.
      const blank = useSession(state => state.blank)
      const phase = useInput(state => state.phase)
      const draft = useInput(state => state.draft)
      const attachments = useInput(state => state.attachmentIds.length)
      const lastSend = useRef(0)
      const [open, setOpen] = useState(false)
      const [placement, setPlacement] = useState(undefined)
      const triggerRef = useRef(null)
      const wrapRef = useRef(null)
      const openTimer = useRef(undefined)
      const closeTimer = useRef(undefined)
      const focusFirst = useRef(false)

      useEffect(() => () => {
        if (openTimer.current !== undefined) clearTimeout(openTimer.current)
        if (closeTimer.current !== undefined) clearTimeout(closeTimer.current)
      }, [])

      const clearTimers = () => {
        if (openTimer.current !== undefined) { clearTimeout(openTimer.current); openTimer.current = undefined }
        if (closeTimer.current !== undefined) { clearTimeout(closeTimer.current); closeTimer.current = undefined }
      }

      const openNow = () => {
        clearTimers()
        setOpen(true)
      }

      const closeNow = (refocus) => {
        clearTimers()
        setOpen(false)
        if (refocus === true && triggerRef.current !== null) triggerRef.current.focus()
      }

      const scheduleOpen = () => {
        if (open) return
        if (closeTimer.current !== undefined) { clearTimeout(closeTimer.current); closeTimer.current = undefined }
        if (openTimer.current !== undefined) return
        openTimer.current = setTimeout(() => {
          openTimer.current = undefined
          setOpen(true)
        }, OPEN_DELAY_MS)
      }

      const scheduleClose = () => {
        if (openTimer.current !== undefined) { clearTimeout(openTimer.current); openTimer.current = undefined }
        if (closeTimer.current !== undefined) return
        closeTimer.current = setTimeout(() => {
          closeTimer.current = undefined
          setOpen(false)
        }, CLOSE_DELAY_MS)
      }

      // Place the panel against the glyph whenever it opens or the window moves.
      useLayoutEffect(() => {
        if (!open) { setPlacement(undefined); return }
        const place = () => {
          const el = triggerRef.current
          if (el === null) return
          const r = el.getBoundingClientRect()
          const margin = 8
          const left = Math.max(margin, Math.min(r.left, window.innerWidth - margin - PANEL_WIDTH))
          const above = r.top > 260
          setPlacement(above
            ? { left, side: 'above', offset: window.innerHeight - r.top }
            : { left, side: 'below', offset: r.bottom })
        }
        place()
        window.addEventListener('resize', place)
        window.addEventListener('scroll', place, true)
        return () => {
          window.removeEventListener('resize', place)
          window.removeEventListener('scroll', place, true)
        }
      }, [open])

      // A keyboard open moves focus to the first enabled item; a mouse open
      // leaves the caret in the composer.
      useLayoutEffect(() => {
        if (!open || !focusFirst.current || placement === undefined) return
        focusFirst.current = false
        const wrap = wrapRef.current
        const first = wrap === null ? null : wrap.querySelector('.dgc-item:not(:disabled)')
        if (first !== null) first.focus()
      }, [open, placement])

      useEffect(() => {
        if (!open) return
        const onDown = (event) => {
          const target = event.target
          if (triggerRef.current !== null && triggerRef.current.contains(target)) return
          if (wrapRef.current !== null && wrapRef.current.contains(target)) return
          closeNow()
        }
        document.addEventListener('pointerdown', onDown, true)
        return () => document.removeEventListener('pointerdown', onDown, true)
      }, [open])

      if (blank === true || inputActions === undefined) return null

      const sending = phase === 'adjudicating' || phase === 'submitting' || phase === 'sending'
      const dirty = draft.trim() !== '' || attachments > 0
      const locked = sending || dirty
      const note = sending ? t('busy') : dirty ? t('dirty') : undefined

      const send = (prompt) => {
        if (locked) return
        const now = Date.now()
        if (now - lastSend.current < COOLDOWN_MS) return
        lastSend.current = now
        inputActions.setDraft(prompt)
        inputActions.submit()
        closeNow()
      }

      const onTriggerKeyDown = (event) => {
        if (event.key === 'Escape') { closeNow(); return }
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
          event.preventDefault()
          focusFirst.current = true
          openNow()
        }
      }

      const onPanelKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          closeNow(true)
          return
        }
        if (event.key === 'Tab') {
          event.preventDefault()
          closeNow(true)
          return
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
        event.preventDefault()
        const wrap = wrapRef.current
        if (wrap === null) return
        const items = Array.from(wrap.querySelectorAll('.dgc-item'))
        const current = items.indexOf(document.activeElement)
        const delta = event.key === 'ArrowDown' ? 1 : -1
        let next = current
        for (let step = 0; step < items.length; step++) {
          next = (next + delta + items.length) % items.length
          if (!items[next].disabled) break
        }
        if (next >= 0 && next < items.length) items[next].focus()
      }

      const trigger = h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'dgc-trigger',
        'aria-label': t('trigger'),
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'data-open': open ? '' : undefined,
        // Keep the caret in the editor: a mouse press on a control must not
        // move focus out of the composer before the click lands.
        onMouseDown: (event) => { event.preventDefault() },
        onPointerEnter: (event) => { if (event.pointerType !== 'touch') scheduleOpen() },
        onPointerLeave: (event) => { if (event.pointerType !== 'touch') scheduleClose() },
        onClick: () => { openNow() },
        onKeyDown: onTriggerKeyDown,
      }, h(CommitGlyph))

      if (!open) return trigger

      const wrapStyle = {
        left: placement === undefined ? 0 : placement.left,
        width: PANEL_WIDTH,
        visibility: placement === undefined ? 'hidden' : 'visible',
      }
      if (placement !== undefined && placement.side === 'above') {
        wrapStyle.bottom = placement.offset
        wrapStyle.paddingBottom = 8
      } else {
        wrapStyle.top = placement === undefined ? 0 : placement.offset + 4
        wrapStyle.paddingTop = 8
      }

      const panel = createPortal(h('div', {
        ref: wrapRef,
        className: 'dgc-panel-wrap',
        style: wrapStyle,
        onPointerEnter: (event) => {
          if (event.pointerType !== 'touch') {
            if (closeTimer.current !== undefined) { clearTimeout(closeTimer.current); closeTimer.current = undefined }
          }
        },
        onPointerLeave: (event) => { if (event.pointerType !== 'touch') scheduleClose() },
      },
        h('div', {
          className: 'dgc-panel',
          role: 'menu',
          'aria-label': t('menu'),
          onKeyDown: onPanelKeyDown,
        },
          note === undefined ? null : h('div', { className: 'dgc-note' }, note),
          ACTIONS.map(action => h('button', {
            key: action.id,
            type: 'button',
            role: 'menuitem',
            className: 'dgc-item',
            disabled: locked,
            onClick: () => { send(action.prompt) },
          },
            h('span', { className: 'dgc-item-label' }, t(action.id)),
            h('span', { className: 'dgc-item-hint' }, t(`${action.id}.hint`))))),
        ), document.body)

      return h(React.Fragment, null, trigger, panel)
    }

    /* --------------------------------------------------------------- plugin */

    function mountStyles() {
      if (typeof document === 'undefined') return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = NAME
      tag.dataset.pluginCss = `${NAME}/styles.css`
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
        }, CommitMenu))
      },
    }
  },
})

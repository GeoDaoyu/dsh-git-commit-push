/**
 * dsh-git-commit-push — browser half.
 *
 * One git branch glyph with a short "Commit & push" label in the composer tool
 * row. Clicking it (or activating it from the keyboard) opens a small panel
 * with the three commit workflows of a stepwise task:
 *
 *   submit        commit only this Session's changes in one commit
 *   split submit  split only this Session's changes into logical commits
 *   push          commit only this Session's changes, then push
 *
 * Every action sends its instruction straight into the session through the Session
 * face (`binding.session.prompt` — the call the composer's own sink makes), so
 * the ordinary admission and queue path applies while the composer is left
 * completely alone: the draft, its chips and attachments, and any in-flight
 * send are untouched. No Host state and no new Session events are involved.
 *
 * Placement follows the public slot contract only:
 *   - `conversation.input.left`  composer tool row, after the mode chips
 * Fixed overlays portal to the document body because the composer is their
 * containing block.
 */
window.__ModuleLoader__.load({
  id: 'dsh-git-commit-push',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const { useCallback, useEffect, useLayoutEffect, useRef, useState } = React

    const NAME = 'dsh-git-commit-push'
    const NS = 'gitCommit'

    /* A second click before the first message settles would send twice; the
       session round-trip can be short enough to land inside one double-click. */
    const COOLDOWN_MS = 600

    const PANEL_WIDTH = 236
    const PANEL_GAP = 6

    /* ------------------------------------------------------------ actions */

    /* The exact text each item sends. Change a prompt here to change the
       instruction; nothing else in the plugin depends on the wording. */
    const ACTIONS = [
      { id: 'commit', prompt: 'commit only the changes made in this session in one commit; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
      { id: 'split', prompt: 'split only the changes made in this session into logical commits; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
      { id: 'push', prompt: 'commit only the changes made in this session (if any), then push; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
    ]

    /** Human text for one Remote failure or thrown error. */
    function failureText(error) {
      if (error !== null && typeof error === 'object') {
        if (typeof error.message === 'string' && error.message !== '') return error.message
        if (typeof error.code === 'string' && error.code !== '') return error.code
      }
      return error === undefined || error === null ? '' : String(error)
    }

    const zh = {
      trigger: '提交推送',
      'trigger.tooltip': '选一个动作：提交、拆分提交或推送',
      menu: 'Git 动作',
      commit: '提交',
      'commit.hint': '一次性提交当前全部改动',
      split: '拆分提交',
      'split.hint': '拆成多个逻辑 commit',
      push: '推送',
      'push.hint': '有未提交的改动就先提交，再推送',
      sending: '正在发送…',
      'error.send': '发送失败，请重试',
      'error.session': '当前会话不可用',
    }

    const en = {
      trigger: 'Commit & push',
      'trigger.tooltip': 'Pick an action: commit, split commit, or push',
      menu: 'Git actions',
      commit: 'Commit',
      'commit.hint': 'One commit for all current changes',
      split: 'Split commit',
      'split.hint': 'Several logical commits',
      push: 'Push',
      'push.hint': 'Commit anything pending, then push',
      sending: 'Sending…',
      'error.send': 'Could not send, please retry',
      'error.session': 'This conversation is unavailable',
    }

    /* -------------------------------------------------------------- styles */

    /* The trigger wears the same 28px height and label typography as the mode
       chips; the panel copies the host menu surface (same tokens as the
       schedule panel) so it follows light and dark without a second palette. */
    const STYLES = `
.dgc-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  gap: 4px;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}
.dgc-trigger-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* The mode chips drop their labels in a narrow composer; collapse this label
   at the same point so the row keeps fitting. */
@container (max-width: 460px) {
  .dgc-trigger { padding: 0 6px; }
  .dgc-trigger-label { display: none; }
}
@media (hover: hover) {
  .dgc-trigger:hover, .dgc-trigger[data-open] {
    background: var(--dsw-alias-interactive-bg-hover);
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
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-sizing: border-box;
  padding: 6px;
  border-radius: var(--dsw-radius-lg);
  /* Same l4 card stroke as the DingTalk and schedule-send composer popovers. */
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l4);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
/* Same layers as the host permission menu (ui-primitives MenuSurface): the
   material paints the translucent menu fill, and the backing is the opaque
   page color behind it. The host shows that backing only for macOS native
   vibrancy; touch devices show it too so chat text cannot show through the
   text-only action rows. */
.dgc-material,
.dgc-backing {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.dgc-material {
  z-index: -1;
  background: var(--dsw-menu-surface-fill);
  backdrop-filter: var(--dsw-menu-backdrop-filter);
}
.dgc-backing {
  z-index: -2;
  display: none;
  background: var(--dsw-alias-bg-base);
}
@media (hover: none), (pointer: coarse) {
  .dgc-backing { display: block; }
}
.dgc-menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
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
  .dgc-item:hover:not([aria-disabled='true']) { background: var(--dsw-alias-interactive-bg-hover); }
}
.dgc-item[aria-disabled='true'] {
  cursor: default;
  opacity: 0.5;
}
.dgc-item:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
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
.dgc-status {
  padding: 4px 8px 2px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.dgc-error {
  padding: 4px 8px 2px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.dgc-error-detail {
  display: block;
  margin-top: 2px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}
`

    /* ----------------------------------------------------------- component */

    /** The git branch mark: a trunk with its two nodes and a fork to a third. */
    function CommitGlyph() {
      return h('svg', { viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: 'M5.2 3.2v9.6',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
        }),
        h('path', {
          d: 'M5.2 9.6c0-2.2 1.7-3.4 3.6-3.4h1.6',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
        }),
        h('circle', { cx: 5.2, cy: 2.8, r: 1.9, fill: 'currentColor' }),
        h('circle', { cx: 5.2, cy: 13.2, r: 1.9, fill: 'currentColor' }),
        h('circle', { cx: 10.9, cy: 6.2, r: 1.9, fill: 'currentColor' }))
    }

    /**
     * The glyph plus its action panel, rendered from standard Session slot props.
     * @param props - standard Session props, the Client context, and the copy.
     */
    function CommitMenu({ t, ctx, sessionId, useSession }) {
      // A blank Session has no staged work yet; the ritual starts once the
      // conversation has a working directory and something happened in it.
      const blank = useSession(state => state.blank)
      const [open, setOpen] = useState(false)
      const [placement, setPlacement] = useState(undefined)
      const [busy, setBusy] = useState(false)
      const [feedback, setFeedback] = useState(undefined)
      const triggerRef = useRef(null)
      const wrapRef = useRef(null)
      const focusedRef = useRef(false)
      const focusLastRef = useRef(false)
      const pending = useRef(false)
      const lastSend = useRef(0)
      const openRef = useRef(false)
      openRef.current = open

      const close = useCallback((refocus) => {
        openRef.current = false
        setOpen(false)
        focusedRef.current = false
        focusLastRef.current = false
        setFeedback(undefined)
        if (refocus === true && triggerRef.current !== null) triggerRef.current.focus()
      }, [])

      useEffect(() => { close(false) }, [sessionId, close])

      // Place the panel against the glyph whenever it opens or the window moves.
      useLayoutEffect(() => {
        if (!open) { setPlacement(undefined); return undefined }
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

      // Opening focuses the first action, or the last one for ArrowUp.
      useLayoutEffect(() => {
        if (!open || placement === undefined || focusedRef.current) return
        focusedRef.current = true
        const wrap = wrapRef.current
        if (wrap === null) return
        const items = Array.from(wrap.querySelectorAll('.dgc-item'))
        const target = focusLastRef.current ? items[items.length - 1] : items[0]
        focusLastRef.current = false
        if (target !== undefined) target.focus()
      }, [open, placement])

      useEffect(() => {
        if (!open) return undefined
        const onDown = (event) => {
          const target = event.target
          if (triggerRef.current !== null && triggerRef.current.contains(target)) return
          if (wrapRef.current !== null && wrapRef.current.contains(target)) return
          close(false)
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          close(true)
        }
        document.addEventListener('pointerdown', onDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('pointerdown', onDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
        }
      }, [open, close])

      if (blank === true) return null

      const send = (action) => {
        const now = Date.now()
        if (pending.current || now - lastSend.current < COOLDOWN_MS) return
        const binding = sessionId === undefined ? undefined : ctx.sessions.binding(sessionId)
        if (binding === undefined) {
          setFeedback({ text: t('error.session') })
          return
        }
        lastSend.current = now
        pending.current = true
        setBusy(true)
        setFeedback(undefined)
        binding.session.prompt([{ type: 'text', text: action.prompt }], 'queue').then(
          (result) => {
            if (result !== undefined && result.ok === false) {
              lastSend.current = 0
              if (openRef.current) setFeedback({ text: t('error.send'), detail: failureText(result.error) })
              return
            }
            if (openRef.current) close(true)
          },
          (error) => {
            lastSend.current = 0
            if (openRef.current) setFeedback({ text: t('error.send'), detail: failureText(error) })
          },
        ).finally(() => {
          pending.current = false
          setBusy(false)
        })
      }

      const onPanelKeyDown = (event) => {
        if (event.key === 'Tab') {
          event.preventDefault()
          close(true)
          return
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
        event.preventDefault()
        if (busy) return
        const wrap = wrapRef.current
        if (wrap === null) return
        const items = Array.from(wrap.querySelectorAll('.dgc-item'))
        const current = items.indexOf(document.activeElement)
        const delta = event.key === 'ArrowDown' ? 1 : -1
        let next = current
        for (let step = 0; step < items.length; step++) {
          next = (next + delta + items.length) % items.length
          if (items[next].getAttribute('aria-disabled') !== 'true') break
        }
        if (next >= 0 && next < items.length) items[next].focus()
      }

      const toggle = () => {
        if (open) { close(false); return }
        focusLastRef.current = false
        setFeedback(undefined)
        setOpen(true)
      }

      const onTriggerKeyDown = (event) => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
        event.preventDefault()
        const last = event.key === 'ArrowUp'
        if (open) {
          const wrap = wrapRef.current
          if (wrap === null) return
          const items = Array.from(wrap.querySelectorAll('.dgc-item'))
          const target = last ? items[items.length - 1] : items[0]
          if (target !== undefined) target.focus()
          return
        }
        focusLastRef.current = last
        setFeedback(undefined)
        setOpen(true)
      }

      const trigger = h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'dgc-trigger',
        'aria-label': t('trigger'),
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'data-open': open ? '' : undefined,
        title: t('trigger.tooltip'),
        onClick: toggle,
        onKeyDown: onTriggerKeyDown,
      },
        h(CommitGlyph),
        h('span', { className: 'dgc-trigger-label' }, t('trigger')))

      if (!open) return trigger

      const wrapStyle = {
        left: placement === undefined ? 0 : placement.left,
        width: PANEL_WIDTH,
        visibility: placement === undefined ? 'hidden' : 'visible',
      }
      if (placement !== undefined && placement.side === 'above') {
        wrapStyle.bottom = placement.offset + PANEL_GAP
      } else {
        wrapStyle.top = (placement === undefined ? 0 : placement.offset) + PANEL_GAP
      }

      const panel = createPortal(h('div', {
        ref: wrapRef,
        className: 'dgc-panel-wrap',
        style: wrapStyle,
      },
        h('div', { className: 'dgc-panel', 'data-menu-material': 'translucent' },
          h('div', { className: 'dgc-material', 'aria-hidden': 'true' }),
          h('div', { className: 'dgc-backing', 'aria-hidden': 'true' }),
          h('div', {
            className: 'dgc-menu',
            role: 'menu',
            'aria-label': t('menu'),
            'aria-busy': busy || undefined,
            onKeyDown: onPanelKeyDown,
          },
            ACTIONS.map(action => h('button', {
              key: action.id,
              type: 'button',
              role: 'menuitem',
              className: 'dgc-item',
              'aria-disabled': busy ? 'true' : undefined,
              onClick: () => { send(action) },
            },
              h('span', { className: 'dgc-item-label' }, t(action.id)),
              h('span', { className: 'dgc-item-hint' }, t(`${action.id}.hint`))))),
          busy
            ? h('div', { className: 'dgc-status', role: 'status' }, t('sending'))
            : feedback === undefined
              ? null
              : h('div', { className: 'dgc-error', role: 'alert' },
                h('span', null, feedback.text),
                feedback.detail === undefined || feedback.detail === ''
                  ? null
                  : h('span', { className: 'dgc-error-detail' }, feedback.detail)),
        ),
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
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(() => mountStyles(), `${NAME}: styles`)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), `${NAME}: dictionaries`)

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'git-commit',
          order: 50,
          locale: NS,
        }, props => h(CommitMenu, { ...props, ctx })))
      },
    }
  },
})

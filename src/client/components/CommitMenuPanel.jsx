import { createPortal } from 'react-dom'
import { ACTIONS } from '../actions.js'
import { PANEL_WIDTH } from '../constants.js'

/**
 * The portaled commit menu: three actions plus their pending or failure state.
 * The panel is rendered at the measured coordinates once placement settles.
 */
export function CommitMenuPanel({
  t, wrapRef, placement, busy, feedback, onAction, onKeyDown,
}) {
  const wrapStyle = {
    left: placement === undefined ? 0 : placement.left,
    top: placement === undefined ? 0 : placement.top,
    width: PANEL_WIDTH,
    visibility: placement === undefined ? 'hidden' : 'visible',
  }

  return createPortal(
    <div ref={wrapRef} className="dgc-panel-wrap" style={wrapStyle}>
      <div className="dgc-panel" data-menu-material="translucent">
        <div className="dgc-material" aria-hidden="true" />
        <div className="dgc-backing" aria-hidden="true" />
        <div
          className="dgc-menu"
          role="menu"
          aria-label={t('menu')}
          aria-busy={busy || undefined}
          onKeyDown={onKeyDown}
        >
          {ACTIONS.map(action => (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              className="dgc-item"
              aria-disabled={busy ? 'true' : undefined}
              onClick={() => { onAction(action) }}
            >
              <span className="dgc-item-label">{t(action.id)}</span>
              <span className="dgc-item-hint">{t(`${action.id}.hint`)}</span>
            </button>
          ))}
        </div>
        {busy
          ? <div className="dgc-status" role="status">{t('sending')}</div>
          : feedback === undefined
            ? null
            : (
              <div className="dgc-error" role="alert">
                <span>{feedback.text}</span>
                {feedback.detail === undefined || feedback.detail === ''
                  ? null
                  : <span className="dgc-error-detail">{feedback.detail}</span>}
              </div>
            )}
      </div>
    </div>,
    document.body,
  )
}

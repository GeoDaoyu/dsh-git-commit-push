/**
 * Browser entry for dsh-git-commit-push.
 *
 * Registers the composer menu in conversation.input.left. Each action sends a
 * fixed instruction through the current Session's own prompt path so the
 * composer draft and attachments are left untouched.
 */
import { CommitMenu } from './components/CommitMenu.jsx'
import { messages } from './messages.js'
import menuStyles from './styles/menu.css'
import triggerStyles from './styles/trigger.css'

const NAME = 'dsh-git-commit-push'
const NS = 'gitCommit'
const STYLES = `${triggerStyles}\n${menuStyles}`

/** Mount the plugin stylesheet once for the lifetime of the slot owner. */
function mountStyles() {
  if (typeof document === 'undefined') return () => {}
  const tag = document.createElement('style')
  tag.dataset.plugin = NAME
  tag.dataset.pluginCss = `${NAME}/styles.css`
  tag.textContent = STYLES
  document.head.appendChild(tag)
  return () => { tag.remove() }
}

export const inject = ['slots', 'locale', 'sessions']

export function apply(ctx) {
  ctx.effect(() => mountStyles(), `${NAME}: styles`)
  ctx.effect(() => ctx.locale.register(NS, messages), `${NAME}: dictionaries`)

  ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: 'git-commit',
    order: 50,
    locale: NS,
  }, props => <CommitMenu {...props} ctx={ctx} />))
}

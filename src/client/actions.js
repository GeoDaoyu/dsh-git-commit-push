/* The exact text each action sends. Change a prompt here to change the
   instruction; the menu copy is keyed by the same action id. */
export const ACTIONS = [
  { id: 'commit', prompt: 'commit only the changes made in this session in one commit; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
  { id: 'split', prompt: 'split only the changes made in this session into logical commits; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
  { id: 'push', prompt: 'commit only the changes made in this session (if any), then push; do not touch uncommitted changes from other sessions, and never use git add -A, git add . or git commit -a' },
]

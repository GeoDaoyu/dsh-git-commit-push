/**
 * Host half of dsh-git-commit-push.
 *
 * The plugin owns no Host state and registers no service: the browser half
 * sends the phrase through the session's own prompt call, the same path the
 * composer uses, so there is nothing to install here. No inject keeps the row
 * active in every profile that mounts a Web composer.
 */

/** Nothing to install on the Host; the browser bundle owns the whole feature. */
export function apply() {}

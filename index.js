/**
 * Host half of dsh-git-commit.
 *
 * The plugin owns no Host state and registers no service: the browser half
 * writes the phrase into the composer draft and submits it through the public
 * input actions, so the message follows the ordinary send path exactly. There
 * is nothing to inject, which keeps the row active in every profile that
 * mounts a Web composer.
 */

/** Nothing to install on the Host; the browser bundle owns the whole feature. */
export function apply() {}

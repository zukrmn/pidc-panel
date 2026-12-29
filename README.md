# pidc-panel

A terminal picker for live and recent [Pi](https://pi.dev/) sessions on Linux. Each socket has one dedicated tmux server, with one tmux session per main Pi session. Pi keeps running when you detach, quit the picker, or close the terminal. The panel does not update Pi, change themes, or load personal tmux settings by default.

## Install

Requires Pi, Node.js with native TypeScript stripping for the tests, Bash, a POSIX shell, tmux, fzf, jq, GNU awk (`gawk`), GNU findutils, `flock` (util-linux), and standard GNU command-line tools. The local test setup used Node.js 24.22.1, tmux 3.8, fzf 0.76.0, and jq 1.8.2. The installed Pi SDK layout and session conventions were checked against `@earendil-works/pi-coding-agent` 1.12.0. These are not minimum versions.

From this directory, with `~/.local/bin` on `PATH`:

```sh
support="${XDG_DATA_HOME:-$HOME/.local/share}/pidc-panel"
install -d "$HOME/.local/bin" "$support"
install -m 755 pidc-panel "$HOME/.local/bin/pidc-panel"
install -m 644 bash-env state.ts guard.ts tmux.conf "$support/"
```

## Use

Run `pidc-panel [FOLDER]` in a terminal. The optional folder is the first choice for a new session. The list shows running sessions, compatible subagent panes, and the 50 newest saved sessions not open in this panel. `Enter` attaches to a pane or resumes a saved session. `n` starts a new session in the current folder or a folder from the recent list. `r` renames a session. `x` ends a live main session and its subagents, asking first if any pane is still working or waiting. `j`/`k` move, `/` searches, `Esc` leaves search, and `q` quits the picker. Inside tmux, `Ctrl+q` detaches back to the picker. Ending a session does not delete its saved file.

The panel loads its state and confirmation extensions through non-interactive Bash's `BASH_ENV`. Subagent launchers that inherit it, start Pi through Bash, and set `PI_SUBAGENT_NAME` can report their pane status and request confirmation. `PI_SUBAGENT_AGENT` provides their optional kind label. The command guard recognizes selected command text patterns to prevent accidents. It is **not a sandbox or a security boundary**. Detected commands with no Pi UI are blocked; the guard does not cover every command or launcher.

## Optional settings

See the [optional Pi workflow bundle](workflow/README.md) for default research routing, agent profiles, and skills. The panel does not install it.

Use absolute paths for XDG variables and panel settings.

- `PIDC_PROJECT_ROOT=/path/to/projects` adds immediate child directories to the new-session picker.
- `PIDC_TMUX_CONF=/path/to/tmux.conf` replaces the bundled configuration. Source the bundled file from your custom file, or bind `Ctrl+q` to `detach-client` yourself. Changes require a fresh server or manual tmux reload.
- `PIDC_OPAQUE=1` runs fzf through an existing local `opaque` wrapper for a customized **st** terminal. Leave it unset elsewhere; no wrapper or terminal patch is needed by default.
- `PIDC_SOCKET=another-name` gives the panel a separate tmux server. The default is `pidc-panel`, not the legacy panel's `pidc`. Keep the runtime directory settings consistent for a given socket. For simultaneous independent workflows, use distinct sockets and separate `PI_CODING_AGENT_SESSION_DIR` directories.

By default Pi stores saved sessions under `~/.pi/agent/sessions/`, one subdirectory per working directory. The panel honors `PI_CODING_AGENT_DIR` and, for a flat custom session directory, `PI_CODING_AGENT_SESSION_DIR`. If you set `sessionDir` in Pi settings or launch Pi elsewhere with `--session-dir`, set `PI_CODING_AGENT_SESSION_DIR` for the panel to browse that directory. The panel does not read Pi configuration files itself.

## Limitations and tests

Saved rename uses the public Pi `SessionManager` SDK in the same installation as the `pi` executable. It supports an npm-style launcher or symlink resolving to `dist/bundle/cli.js` or `dist/cli.js`, with `dist/index.js` alongside it. Standalone binaries and arbitrary shell wrappers are not supported for saved rename; resume the session and use Pi's `/name` instead. Pickers on the same socket serialize saved-session resume and rename. A stale resume attaches to the existing pane; a stale saved rename is refused if its session is now open. This does not coordinate with Pi outside that socket, including the legacy panel. Do not open or rename the same saved file concurrently in independent workflows. Renaming a saved session updates its recency.

The picker uses tab-delimited records, so control characters in saved paths are not supported. Picker previews can show conversation content. Temporary picker metadata and rename requests live in a private directory under `${XDG_RUNTIME_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}}/pidc-panel/$PIDC_SOCKET`, not alongside the installed support files. The resume and rename lock lives beside the socket in tmux's private socket directory.

```sh
sh -n pidc-panel && sh -n smoke.sh && bash -n bash-env
node guard.test.ts
sh smoke.sh
```

The smoke test uses `tput` to check the default tmux terminal and runs actual fzf and tmux on isolated sockets with a mock Pi CLI and SDK and synthetic session files. It does not invoke the installed Pi or read your Pi profile.

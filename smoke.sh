#!/bin/sh
# Isolated interactive smoke test. No real Pi process or profile is used.
set -eu
repo=$(dirname "$(realpath "$0")")
tmp=$(mktemp -d /tmp/pidc-panel.XXXXXXXX)
ctl() { tmux -L control -f /dev/null "$@"; }
inner() { tmux -L pidc-panel "$@"; }
cleanup() { ctl kill-server 2>/dev/null || :; inner kill-server 2>/dev/null || :; rm -rf -- "$tmp"; }
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
unset TMUX TMUX_PANE BASH_ENV ENV FZF_DEFAULT_OPTS FZF_DEFAULT_OPTS_FILE FZF_DEFAULT_COMMAND \
	PI_CODING_AGENT_DIR PI_CODING_AGENT_SESSION_DIR PI_SUBAGENT_NAME PI_SUBAGENT_AGENT \
	PIDC_SOCKET PIDC_TMUX_CONF PIDC_OPAQUE PIDC_PROJECT_ROOT
export TMUX_TMPDIR="$tmp" HOME="$tmp/home" XDG_DATA_HOME="$tmp/data space's" \
	XDG_RUNTIME_DIR="$tmp/run space's" XDG_CACHE_HOME="$tmp/cache" XDG_CONFIG_HOME="$tmp/config" \
	PATH="$tmp/bin:/usr/bin:/bin" SHELL=/bin/sh TERM=xterm-256color
export PIDC_PROJECT_ROOT="$tmp/projects"
project="$PIDC_PROJECT_ROOT/folder space's"
share=$XDG_DATA_HOME/pidc-panel
sdk=$tmp/fake-pi/dist
mkdir -p -- "$tmp/bin" "$sdk/bundle" "$share" "$project" "$XDG_RUNTIME_DIR"
cp -- "$repo/bash-env" "$repo/state.ts" "$repo/guard.ts" "$repo/tmux.conf" "$share/"
install -m 755 -- "$repo/pidc-panel" "$tmp/bin/panel space's"
ln -s -- "$sdk/bundle/cli.js" "$tmp/bin/pi"
cat > "$tmp/bin/opaque" <<'SH'
#!/bin/sh
[ -n "$TMUX" ] && [ -n "$TMUX_PANE" ] && [ "$1" = env ] || exit 1
exec "$@"
SH
cat > "$tmp/bin/fzf" <<'SH'
#!/bin/sh
[ -z "$TMUX$TMUX_PANE" ] || exit 1
exec /usr/bin/fzf "$@"
SH
chmod +x -- "$tmp/bin/opaque" "$tmp/bin/fzf"

# The mock CLI loads the real local extensions, with minimal synthetic Pi APIs.
cat > "$sdk/bundle/cli.js" <<'PI'
#!/bin/sh
exec node --input-type=module - "$@" <<'JS'
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { pathToFileURL } from "node:url";
const [e1, state, e2, guard, resume, file] = process.argv.slice(2);
const env = process.env;
assert.deepEqual([e1, state, e2, guard], ["-e", env.PIDC_SHARE + "/state.ts", "-e", env.PIDC_SHARE + "/guard.ts"]);
assert.ok(!resume || resume === "--session");
while (existsSync(env.HOME + "/hold-pi")) await pause(50);
const handlers = new Map();
const emit = (event, data, ctx) => handlers.get(event)(data, ctx);
const pi = {
  on: (event, handler) => handlers.set(event, handler),
  getSessionName: () => "Fake Pi",
  setSessionName: (name) => emit("session_info_changed", { name }),
};
const ctx = { mode: "tui", cwd: process.cwd(), getContextUsage: () => null,
  sessionManager: { getSessionFile: () => file },
  hasUI: true, ui: { select: async () => {
    emit("ui_prompt_start", { title: "Smoke confirmation" });
    return "No, block it";
  } },
};
(await import(pathToFileURL(state).href)).default(pi);
(await import(pathToFileURL(guard).href)).default(pi);
emit("session_start", {}, ctx);
if (env.PI_SUBAGENT_NAME) assert.ok((await emit("tool_call", { input: { command: "sudo true" } }, ctx)).block);
execFileSync("tmux", ["set-option", "-p", "@fake_pid", String(process.pid)]);
console.log("Fake Pi ready");
process.on("SIGUSR1", () => process.exit(0));
setInterval(() => {}, 1000);
JS
PI
chmod +x -- "$sdk/bundle/cli.js"
cat > "$sdk/index.js" <<'JS'
import { appendFileSync } from "node:fs";
export const SessionManager = { open: (path) => ({ appendSessionInfo: (name) => {
  appendFileSync(path, JSON.stringify({ type: "session_info", name }) + "\n");
} }) };
JS

fixture() {
	mkdir -p -- "${1%/*}"
	jq -nc --arg cwd "$project" --arg name "$2" '{type:"session",cwd:$cwd}, {type:"session_info",name:$name}' > "$1"
}
screen() { ctl capture-pane -p -t picker | grep -Fq -- "$1"; }
saved_name() { tail -n 1 "$saved" | jq -e '.name == "Renamed saved"' >/dev/null; }
option() { [ "$(inner display-message -p -t "$1" "#{@$2}")" = "$3" ]; }
wait_for() {
	for i in $(seq 1 100); do "$@" && return; sleep 0.1; done
	printf 'Timed out: %s\n' "$*" >&2
	inner list-panes -a -F '#{session_id} #{pane_id} #{@pi_agent} #{@pi_name} #{@pi_state}' 2>/dev/null | head -10 >&2
	ctl capture-pane -p -t picker | head -30 >&2 || :
	exit 1
}
keys() { ctl send-keys -t picker "$@"; }
closed() { ! "$@" has-session 2>/dev/null; }
start() { ctl new-session -d -s picker -x 130 -y 32 -- "$@" "$tmp/bin/panel space's" "$project"; }
client_count() { [ "$(inner list-clients -F '#{client_session}' 2>/dev/null | wc -l)" -eq "$1" ]; }
resume_stale() {
	ctl new-session -d -s "$1" -- sh -c '
		export PIDC_TTY=$(tty) PIDC_VIEW=$1
		shift
		while [ -e "$HOME/hold-resume" ]; do sleep 0.05; done
		exec env -u TMUX -u TMUX_PANE "$@"
	' resume "$tmp/$1" "$tmp/bin/panel space's" --open "$saved"
}

fixture "$HOME/.pi/agent/sessions/group/session.jsonl" 'Default session'
start env PIDC_OPAQUE=1
wait_for screen 'Default session'
keys q
wait_for closed ctl

fixture "$HOME/profile/sessions/group/session.jsonl" 'Agent directory session'
start env 'PI_CODING_AGENT_DIR=~/profile'
wait_for screen 'Agent directory session'
! screen 'Default session' || exit 1
keys q
wait_for closed ctl

saved="$HOME/override  space's;/session space's.jsonl"
fixture "$saved" 'Override session'
start env 'PI_CODING_AGENT_DIR=~/profile' "PI_CODING_AGENT_SESSION_DIR=~/override  space's\;"
wait_for screen 'Override session'
keys j r
wait_for screen 'New name:'
keys -l 'Renamed saved'
keys Enter
wait_for saved_name
wait_for screen 'Renamed saved'

# Leave the rename prompt open and make two stale views resume before Pi reports state.
keys r
wait_for screen 'New name:'
: > "$HOME/hold-pi"
for stale in resume-a resume-b; do
	mkdir "$tmp/$stale"
	printf '0\t%s\t%s\t%s\n' "$saved" "$project" 'Renamed saved' > "$tmp/$stale/recent"
done
: > "$HOME/hold-resume"
resume_stale resume-a
resume_stale resume-b
rm -- "$HOME/hold-resume"
wait_for client_count 2
if [ "$(inner list-sessions -F '#{session_id}' | wc -l)" -ne 1 ]; then
	inner list-panes -a -F '#{session_id} #{pane_id} #{@pi_file}' | head -10 >&2
	exit 1
fi
wait_for option %0 pi_file "$saved"
option %0 pi_state ''
keys -l 'Stale rename'
keys Enter
wait_for screen 'This session is already open.'
saved_name
keys Enter
ctl send-keys -t resume-a C-q
ctl send-keys -t resume-b C-q
wait_for client_count 0
rm -- "$HOME/hold-pi"
wait_for screen 'Fake Pi'
keys Enter
wait_for screen 'Fake Pi ready'
[ "$(inner show-options -gv default-shell)" = /bin/sh ]
tput -T "$(inner show-options -sv default-terminal)" clear >/dev/null
wait_for option %0 pi_file "$saved"
keys C-q
wait_for screen '1 open'
wait_for screen 'Fake Pi'
! screen 'Renamed saved' || exit 1
keys Enter
wait_for screen 'Fake Pi ready'
keys C-q
wait_for screen '1 open'
keys r
wait_for screen 'New name:'
keys -l 'Renamed live\;'
keys Enter
wait_for option %0 pi_name 'Renamed live;'

inner split-window -d -t %0 -e PI_SUBAGENT_NAME=worker -e PI_SUBAGENT_AGENT=mock -- bash -c pi
wait_for option %1 pi_state waiting
wait_for screen 'needs you'
keys x
wait_for screen 'End it and its subagents?'
keys n Enter
wait_for screen '1 open'
inner has-session -t %0
keys x
wait_for screen 'End it and its subagents?'
keys y Enter
wait_for screen '0 open'

keys n
wait_for screen 'New session in'
keys Enter
wait_for screen 'Fake Pi ready'
pane=$(inner display-message -p '#{pane_id}')
[ "$(inner display-message -p -t "$pane" '#{pane_current_path}')" = "$project" ]
keys C-q
wait_for screen '1 open'
keys q
wait_for closed ctl
inner has-session -t "$pane"
kill -USR1 "$(inner display-message -p -t "$pane" '#{@fake_pid}')"
wait_for closed inner
[ -z "$(find "$XDG_RUNTIME_DIR" -name 'view.*' -print)" ]
printf '%s\n' 'ok: lookup, rename, resume, detach, reattach, subagent confirmation, end and new'
printf '%s\n' 'ok: default socket, opaque environment, duplicate stale resume and stale rename refusal'

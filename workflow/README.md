# Optional Pi workflow

This bundle adds prompt-guided routing, four agent profiles, four skills, and a small research tool bridge. `pidc-panel` does not install or load it, and is not required. The routing is a default for the model, not an enforcement mechanism.

## Requirements and packages

Use [Pi](https://pi.dev/) (setup documented for 1.12.0), Node.js 22.19 or newer, Bash, and tmux. The package install needs Git and npm (or the package manager configured in Pi). Start Pi inside tmux, and make sure `pi`, `bash`, and `tmux` are on the `PATH` seen inside that tmux server, not just in your current shell.

You need your own working Pi model and network access to the services you use. The model must be available and authenticated in the **child** Pi too: a provider registered only by another extension in the main session may be missing there. Start with a built-in provider or one configured through Pi's `models.json`; no credentials or private settings are included. Web providers see the queries you send, so use only public, non-sensitive inputs for web research.

Review the pinned [launcher](https://github.com/amosblomqvist/pi-interactive-subagents/tree/c3e8b53c0754ae5ccc19fdab5a7481ec039bc2f7) and [web extension](https://github.com/nicobailon/pi-web-access/tree/33ee3567650038168ddca0ecaa42e8177eaec29a) before installing. Pi extensions run with your permissions. If a package is already installed, check `pi list` and reconcile its existing entry with the pin rather than adding a second copy. Keep any deliberate package resource filters that still allow these extensions to load. Use personal installs, not `pi install -l`: the bridge resolves the web package from the active agent directory.

```sh
export PI_CODING_AGENT_DIR="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
pi install git:github.com/amosblomqvist/pi-interactive-subagents@c3e8b53c0754ae5ccc19fdab5a7481ec039bc2f7 &&
  pi install git:github.com/nicobailon/pi-web-access@33ee3567650038168ddca0ecaa42e8177eaec29a
```

Set `PI_CODING_AGENT_DIR` to the same directory each time you start Pi, including in tmux. With Pi's `--agent-dir` option, make it match the environment variable. Stop if installation fails or another extension supplies the same tool names. In particular, the pinned launcher gives a legacy `extensions/web-search/index.ts` inside the agent directory precedence over this bridge. Resolve the conflict before testing; the bridge does not replace existing extensions or mappings.

## Fresh setup

From the checkout root, copy the public files to the active personal agent directory. Review any existing copies first; do not overwrite custom files just to enable this workflow.

```sh
bundle="$PWD/workflow"
dest="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
mkdir -p "$dest/agents" "$dest/skills" "$dest/extensions" &&
  cp -i "$bundle/agents/"* "$dest/agents/" &&
  cp -i "$bundle/extensions/pidc-research-tools.ts" "$dest/extensions/"
for skill in suckless-development translate caveman ponytail; do
  mkdir "$dest/skills/$skill" && cp -i "$bundle/skills/$skill/"* "$dest/skills/$skill/"
done
```

If the agent directory has no instruction file, install [`AGENTS.md`](AGENTS.md) with `cp -i "$bundle/AGENTS.md" "$dest/AGENTS.md"`. If `AGENTS.override.md`, `AGENTS.md`, `AGENTS.MD`, `CLAUDE.md`, or `CLAUDE.MD` already exists there, merge the workflow into the file Pi already loads instead of replacing it or creating a competing file. For project-only routing, merge it into the active instructions at the project root (`AGENTS.md`, not `.pi/AGENTS.md`).

## Upgrade from the earlier bundle

Keep existing valid profiles, skills, and settings. For the **active** `researcher.md`, replace it with the [new profile](agents/researcher.md) or merge its tools and prompt, removing `web_fetch`. The launcher prefers a matching profile in the current project's `.pi/agents/` over personal `agents/`, then the bundled profile. Do not leave an older project copy shadowing the updated personal one. Merge the [worker's delegation guidance](agents/worker.md) so it sends external research back to the main session by default. Copy the bridge as above, install or reconcile the pins, and add or merge the routing instructions if not already present. Apply the web configuration below and start a fresh Pi session.

## Web configuration

Merge these top-level fields into the active `web-search.json`, rather than replacing an existing file:

```json
{
  "toolActivation": "eager",
  "toolExposure": "direct"
}
```

With the recommended explicit `PI_CODING_AGENT_DIR`, the pinned web extension uses `$PI_CODING_AGENT_DIR/web-search.json`. Without it, when `XDG_CONFIG_HOME` is set, it prefers an existing `$XDG_CONFIG_HOME/pi/web-search.json`, then the legacy `$HOME/.pi/web-search.json`, otherwise the XDG path. With neither variable, it prefers an existing `$HOME/.pi/agent/web-search.json`, then the legacy file, otherwise the agent-directory path. If exporting `PI_CODING_AGENT_DIR` changes which file is read, preserve your existing configuration and merge needed settings into the new active file locally.

The four tools are enabled by default. If you have `tools` overrides, ensure `webSearch`, `sourceCheck`, `fetchContent`, and `getSearchContent` are not disabled (`enabled: false`). `webSearch.enabled: false` also disables search and source checking unless their individual `tools` entries enable them. Keep the default names; remove conflicting `toolNames` overrides for these four keys. Set `direct` explicitly even though it is the pinned default. Together with eager activation, it makes the tools available without `web_enable`, which is not on the child's allowlist. Exa MCP supports keyless search when Exa is selected; other capabilities or providers may require their own credentials. Use the provider's documented setup and normal access controls.

## Verify from the main session

1. Start a fresh Pi in tmux and send a plain prompt, `Research X and cite official sources`, replacing X with a public topic. Check that Pi calls `subagent` with `agent: "researcher"`, then wait for the child to return checked citations. A citation-only answer without a tool handoff does not test routing.
2. To diagnose the launcher or child separately, run `/subagent researcher <task>` in the main session. A pane opening only proves launch. If the child reports no model or fails to connect, check its startup model and provider configuration first. Then check that it can actually search and inspect public sources.

If the bridge warns, the child cannot start or lacks tools, or providers cannot verify sources, report the failure instead of pretending they were checked or quietly using the main session's web tools. This setup supports launching the researcher from the **main** Pi session only. Restricted children start with `--no-extensions` and load only the explicitly supplied extensions; the bridge is not carried into a nested worker just because that worker can spawn other profiles.

From the checkout, `node --test workflow/research-tools.test.ts` checks the bridge offline with a mock launcher. It does not start Pi or access providers.

## Profiles and skills

| Profile | Role |
| --- | --- |
| `scout` | Read-only local investigation |
| `reviewer` | Independent read-only verification |
| `researcher` | Source-based research, no shell |
| `worker` | Implementation and tests; may spawn only `scout` and `researcher` |

The profiles do not set `model`. Unless a spawn requests a model or the profile sets one, a fresh child uses Pi's startup model selection, not the parent session's current model. `scout` and `reviewer` use `safe_bash`, which blocks some patterns but is **not** a sandbox. Use these profiles only for trusted tasks and inputs.

Skills work without the launcher and can also live in a trusted project's `.pi/skills/`. Pi warns on duplicate names. Try `/skill:translate en Bonjour`.

- [`suckless-development`](skills/suckless-development/SKILL.md): Small Unix-style tools and conventions.
- [`translate`](skills/translate/SKILL.md): Formal and casual translations without extra tools.
- [`caveman`](skills/caveman/SKILL.md): Verbatim from [pinned upstream](https://github.com/JuliusBrussee/caveman/tree/0d95a81d35a9f2d123a5e9430d1cfc43d55f1bb0/skills/caveman); [MIT notice, Julius Brussee](skills/caveman/LICENSE).
- [`ponytail`](skills/ponytail/SKILL.md): Verbatim from [pinned upstream](https://github.com/DietrichGebert/ponytail/tree/b6c04480c03e8db2f035751d7c46289779ec3362/skills/ponytail); [MIT notice, DietrichGebert](skills/ponytail/LICENSE).

The four agent profiles are adapted from [pi-interactive-subagents](https://github.com/amosblomqvist/pi-interactive-subagents), copyright (c) 2026 HazAT, under the [MIT License](agents/LICENSE). Keep the adjacent license notices when redistributing these files.

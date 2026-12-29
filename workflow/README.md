# Optional Pi workflow

These profiles and skills are examples you can opt into. `pidc-panel` does not install or load them. Pi, the subagent extension, and the panel are versioned independently.

## Agents

| Profile | Role |
| --- | --- |
| `scout` | Read-only local investigation |
| `reviewer` | Independent read-only verification |
| `researcher` | Source-based research, with optional web tools and no shell |
| `worker` | Implementation and tests; may spawn only `scout` and `researcher` |

Agent profiles require [pi-interactive-subagents](https://github.com/amosblomqvist/pi-interactive-subagents). Review the extension before installing it. If you want to add it to your Pi configuration, run:

```sh
pi install git:github.com/amosblomqvist/pi-interactive-subagents
```

Use `-l` with `pi install` to declare it for the current project instead. Run Pi in a multiplexer supported by the extension, such as tmux. For the same agent name, the extension chooses `.pi/agents/` in the working directory, then `${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/agents/`, then its bundled profile. Use `/subagent scout <task>` to try a copied profile.

The profiles do not set `model`. The launcher uses a spawn's `model` argument first, then the profile's `model` field if set. With neither, it passes no `--model` option, so a fresh child uses Pi's configured startup default or Pi's automatic model selection, not the parent session's current model. Set `model` in your own copy or override it per spawn if needed.

The extension allowlists tools in each child. `scout` and `reviewer` use built-in read tools and the extension's `safe_bash`, which blocks some command patterns but is **not** a read-only sandbox. Use these profiles only for trusted tasks and inputs.

The `researcher` profile lists `web_search` and `web_fetch` as optional tools. A separate web extension and its own configuration may be required. The launcher disables normal extension discovery for restricted children and loads only backing extensions it can resolve for allowlisted tools. Depending on the installed release, that may use known paths or a tool registration hook. Check the extension's tool mapping for your version. If your setup exposes tools under different names, such as `fetch_content`, adapt the tool list in your copy only after confirming the launcher can load them. Without working web tools, the profile reports what it cannot verify.

## Skills

Skills work with standard Pi and do not need the subagent extension. Put each skill directory under `.pi/skills/` in a trusted project, or under `${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/skills/` for personal use. Pi resolves skills separately from agent profiles and warns on duplicate skill names. Check for existing copies before adding one. Invoke an installed skill by name, for example `/skill:translate en Bonjour`.

- [`suckless-development`](skills/suckless-development/SKILL.md): Small Unix-style tools and conventions.
- [`void-workstation`](skills/void-workstation/SKILL.md): Void Linux packages, services, and desktop setup.
- [`translate`](skills/translate/SKILL.md): Formal and casual translations without extra tools.
- [`caveman`](skills/caveman/SKILL.md): Verbatim from [pinned upstream](https://github.com/JuliusBrussee/caveman/tree/0d95a81d35a9f2d123a5e9430d1cfc43d55f1bb0/skills/caveman); [MIT notice, Julius Brussee](skills/caveman/LICENSE).
- [`ponytail`](skills/ponytail/SKILL.md): Verbatim from [pinned upstream](https://github.com/DietrichGebert/ponytail/tree/b6c04480c03e8db2f035751d7c46289779ec3362/skills/ponytail); [MIT notice, DietrichGebert](skills/ponytail/LICENSE).

## Copy only what you want

Run from the root of this checkout. Set `dest` to your chosen `.pi` or personal Pi directory. The examples copy one profile and one skill; run just the part you want. The profile copy prompts before replacing an existing file, and the skill copy refuses an existing directory. Include the adjacent license notices when redistributing the profiles or skills.

```sh
bundle="$PWD/workflow"
dest="$PWD/.pi"  # Or: dest="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"

agent=scout
mkdir -p "$dest/agents" && cp -i "$bundle/agents/$agent.md" "$dest/agents/"

skill=translate
mkdir -p "$dest/skills" && mkdir "$dest/skills/$skill" &&
  cp -i "$bundle/skills/$skill/"* "$dest/skills/$skill/"
```

## Attribution

The four agent profiles are adapted from [pi-interactive-subagents](https://github.com/amosblomqvist/pi-interactive-subagents), copyright (c) 2026 HazAT, under the [MIT License](agents/LICENSE).

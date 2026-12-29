/*
 * Publishes what this pi is doing as options of its own tmux pane (@pi_*), where pidc-panel reads them.
 * The state dies with the pane, so nothing stale is left behind. Loaded only in sessions opened by the panel.
 */
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { execFile } from "node:child_process";
import { type FSWatcher, mkdirSync, readFileSync, rmSync, watch } from "node:fs";
import { join } from "node:path";

const clean = (v: unknown) => String(v ?? "").replace(/[\s\x00-\x1f\x7f-\x9f]+/g, " ").trim().slice(0, 200);
const cleanPath = (v: unknown) => typeof v === "string" && !/[\x00-\x1f\x7f-\x9f]/.test(v) ? v : "";
// tmux treats a trailing semicolon as a command separator, even in argv.
const tmuxArg = (v: string) => v.replace(/;$/, "\\;");
const title = (prompt?: string) => prompt?.replace(/(\/tmp\/pi-clipboard-\S+\s*)+/g, "[image] ");
const k = (n: number) => `${Math.round(n / 1000)}k`;

export default function (pi: ExtensionAPI) {
	const pane = process.env.TMUX_PANE;
	const run = process.env.PIDC_RUN;
	if (!pane || !run) return;

	const all: Record<string, unknown> = {};
	let on = false, busy = false, again = false;
	let renames: FSWatcher | undefined;

	/* One tmux call at a time, the last state always wins */
	const flush = () => {
		if (busy) { again = true; return; }
		busy = true;
		again = false;
		const args = Object.entries(all).flatMap(([key, v]) => [";", "set-option", "-p", "-t", pane, `@pi_${key}`, tmuxArg(key === "file" ? cleanPath(v) : clean(v))]);
		execFile("tmux", args.slice(1), () => { busy = false; if (again) flush(); });
	};
	const set = (patch: Record<string, unknown>) => {
		if (!on) return;
		if (patch.state && patch.state !== all.state) all.since = Math.floor(Date.now() / 1000);
		Object.assign(all, patch);
		flush();
	};

	const usage = (ctx: ExtensionContext) => {
		const u = ctx.getContextUsage();
		return u?.percent == null ? {} : { ctx: Math.round(u.percent), tokens: `${k(u.tokens ?? 0)}/${k(u.contextWindow)}` };
	};
	const model = (ctx: ExtensionContext) => ({ model: ctx.model?.id, think: ctx.thinkingLevel });
	const firstPrompt = (ctx: ExtensionContext) => {
		const e: any = ctx.sessionManager.getEntries().find((x: any) => x.type === "message" && x.message.role === "user");
		const c = e?.message.content;
		return typeof c === "string" ? c : c?.find((x: any) => x.type === "text")?.text;
	};

	pi.on("session_start", (_e, ctx) => {
		on = ctx.mode === "tui"; /* a "pi -p" run by the bash tool shares this pane and must stay silent */
		set({
			state: "idle", now: "", ...model(ctx), ...usage(ctx), cwd: ctx.cwd,
			agent: process.env.PI_SUBAGENT_NAME ? process.env.PI_SUBAGENT_AGENT || "fork" : "",
			name: process.env.PI_SUBAGENT_NAME || pi.getSessionName() || title(firstPrompt(ctx)) || "new session",
			file: ctx.sessionManager.getSessionFile(),
		});
		if (!on) return;
		mkdirSync(run, { recursive: true, mode: 0o700 });
		renames = watch(run, (_ev, f) => {
			if (f !== `${pane}.name`) return;
			try {
				const name = readFileSync(join(run, f), "utf8").trim();
				rmSync(join(run, f));
				if (name) pi.setSessionName(name);
			} catch { /* second event for the same file */ }
		});
	});
	pi.on("session_shutdown", () => renames?.close());
	pi.on("session_info_changed", (e) => { if (e.name) set({ name: e.name }); });
	pi.on("model_select", (_e, ctx) => set(model(ctx)));
	pi.on("thinking_level_select", (_e, ctx) => set(model(ctx)));

	pi.on("before_agent_start", (e) => { if (all.name === "new session") set({ name: title(e.prompt) }); });
	pi.on("agent_start", () => set({ state: "working", now: "thinking" }));
	pi.on("turn_end", (_e, ctx) => set({ now: "thinking", ...usage(ctx) }));
	pi.on("agent_settled", (_e, ctx) => set({ state: "idle", now: "", ...usage(ctx) }));
	pi.on("tool_execution_start", (e) => {
		const a: any = e.args ?? {};
		set({ now: `${e.toolName} ${a.command ?? a.path ?? a.query ?? a.url ?? a.name ?? ""}` });
	});
	pi.on("tool_execution_end", () => set({ now: "thinking" }));
	pi.on("ui_prompt_start", (e) => set({ state: "waiting", now: e.title || "a question for you" }));
	pi.on("ui_prompt_end", (_e, ctx) => set(ctx.isIdle() ? { state: "idle", now: "" } : { state: "working", now: "thinking" }));
}

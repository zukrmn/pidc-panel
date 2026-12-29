/*
 * Asks before a shell command that needs root, deletes a folder, pushes to git, changes a running container or reads pass.
 * Loaded in the main session and compatible subagents. A detected command with no UI is blocked.
 * This is accident confirmation based on command text, not a sandbox or a security boundary.
 * Check: node guard.test.ts
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const Q = `["'\\x60]`;
/* Where a command can begin: a line, a separator, a wrapper such as xargs or sudo, sh -c "...", or anything given to ssh */
const START =
	`(?:^|[;&|(){}\\n\\x60]|(?:^|\\s)-\\w*c\\s*["']|\\bssh\\b[^;&|\\n]*?[\\s"']` +
	`|(?<![\\w./-])(?:then|do|else|if|while|until|exec|command|env|xargs|nohup|setsid|time|timeout|nice|eval|!|-exec|-execdir)` +
	`\\s+(?:-\\S+\\s+|\\d+\\w*\\s+)*["']?)\\s*(?:\\w+=\\S*\\s+)*\\\\?(?:[\\w./~-]*/)?`;
const END = `(?=$|\\s|[;&|)}]|${Q})`;
const ARGS = `[^;&|\\n]*`;
const GIT = `git(?:\\s+-[Cc]\\s+(?:"[^"]*"|'[^']*'|\\S+)|\\s+-\\S+)*\\s+`;

const RULES: [string, RegExp][] = [
	["Run as root", `(?:sudo|doas|su)${END}`],
	["Delete a folder", `rm\\b(?=${ARGS}\\s(?:-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)${END})`],
	["Delete a folder", `find\\b(?=${ARGS}\\s-delete${END})`],
	["Delete untracked folders", `${GIT}clean\\b(?=${ARGS}\\s-[a-zA-Z]*d)`],
	["Push to git", `${GIT}push${END}`],
	["Change a container", `docker(?:-compose)?\\b(?=${ARGS}\\s(?:stop|rm|rmi|restart|kill|down|up|start|exec|pause|unpause|update|rename|cp|prune)${END})`],
	["Read a password", `pass[ \\t]+[\\w./"'$-]`],
].map(([why, re]) => [why, new RegExp(START + re)] as [string, RegExp]);

/* A separator inside quotes is text (rg 'a|b'), unless the quotes hold a command: sh -c, eval, $(...) */
const plain = (command: string) =>
	command.replace(/\\\n/g, " ").replace(/(-\w*c\s*|\beval\s+)?("(?:\\.|[^"\\])*"|'[^']*')/g, (all, runs, text) =>
		runs || (text[0] === '"' && /\$\(|`/.test(text)) ? all : text.replace(/[;&|(){}]/g, " "));

export const risky = (command: string) => RULES.find(([, re]) => re.test(plain(command)))?.[0];

export default function (pi: ExtensionAPI) {
	pi.on("tool_call", async (event, ctx) => {
		const command = (event.input as { command?: unknown }).command;
		const why = typeof command === "string" && risky(command);
		if (!why) return;
		const answer = ctx.hasUI &&
			(await ctx.ui.select(`${why}?\n\n${(command as string).slice(0, 800)}`, ["No, block it", "Yes, run it once"], { blockedKind: "permission" }));
		if (answer !== "Yes, run it once")
			return { block: true, reason: `${why}: not approved by the user. Do not try another way; go on without it or say what is blocked.` };
	});
}

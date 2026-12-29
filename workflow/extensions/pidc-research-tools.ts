import { existsSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";

const tools = ["web_search", "source_check", "fetch_content", "get_search_content"];

export default function (pi: ExtensionAPI) {
  pi.on("session_start", (_event, ctx) => {
    if (process.env.PI_SUBAGENT_NAME) return;

    const warn = (reason: string) => {
      const message = `pidc research bridge: ${reason}. See the workflow setup before delegating web research.`;
      if (ctx.hasUI) ctx.ui.notify(message, "warning");
      else console.warn(message);
    };

    const registry = (globalThis as typeof globalThis & {
      __pi_interactive_subagents?: { registerToolExtension(name: string, entry: string): void };
    }).__pi_interactive_subagents;
    if (typeof registry?.registerToolExtension !== "function") {
      return warn("pi-interactive-subagents tool registry is unavailable");
    }

    const agentDir = getAgentDir();
    const entry = join(agentDir, "git", "github.com", "nicobailon", "pi-web-access", "index.ts");
    if (!existsSync(entry)) return warn("pi-web-access Git package entry is missing from the active agent directory");

    // The pinned launcher prefers this legacy path over registered entries.
    if (existsSync(join(agentDir, "extensions", "web-search", "index.ts"))) {
      return warn("legacy extensions/web-search/index.ts takes precedence over the web_search mapping");
    }

    for (const tool of tools) {
      try {
        registry.registerToolExtension(tool, entry);
      } catch (error) {
        return warn(`could not register ${tool}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  });
}

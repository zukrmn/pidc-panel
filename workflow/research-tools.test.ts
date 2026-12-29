// Run with: node --test workflow/research-tools.test.ts
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

await test("bridge registers only the research allowlist and warns without replacing conflicts", async (t) => {
  const agentDir = mkdtempSync(join(tmpdir(), "pidc-research-test-"));
  t.after(() => rmSync(agentDir, { recursive: true, force: true }));
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier !== "@earendil-works/pi-coding-agent") return next(specifier, context);
      return { url: `data:text/javascript,${encodeURIComponent(`export const getAgentDir = () => ${JSON.stringify(agentDir)}`)}`, shortCircuit: true };
    },
  });
  const { default: bridge } = await import("./extensions/pidc-research-tools.ts").finally(() => hooks.deregister());
  const warnings: string[] = [];
  const ctx = { hasUI: true, ui: { notify: (message: string) => warnings.push(message) } };
  let start: () => void = () => assert.fail("missing session_start handler");
  bridge({ on(event, handler) {
    assert.equal(event, "session_start");
    start = () => handler({ reason: "startup" }, ctx);
  } } as Parameters<typeof bridge>[0]);
  const registry = new Map<string, string>();
  const key = "__pi_interactive_subagents";
  const globals = globalThis as Record<string, unknown>;
  const child = process.env.PI_SUBAGENT_NAME;
  t.after(() => {
    delete globals[key];
    if (child === undefined) delete process.env.PI_SUBAGENT_NAME;
    else process.env.PI_SUBAGENT_NAME = child;
  });
  delete process.env.PI_SUBAGENT_NAME;

  start();
  assert.match(warnings.pop()!, /registry is unavailable/);
  globals[key] = { registerToolExtension(name: string, entry: string) {
    if (registry.has(name) && registry.get(name) !== entry) throw new Error("refusing to overwrite");
    registry.set(name, entry);
  } };
  start();
  assert.match(warnings.pop()!, /Git package entry is missing/);

  const entry = join(agentDir, "git/github.com/nicobailon/pi-web-access/index.ts");
  mkdirSync(dirname(entry), { recursive: true });
  writeFileSync(entry, "");
  registry.set("web_search", "other.ts");
  start();
  assert.match(warnings.pop()!, /could not register web_search: refusing to overwrite/);
  assert.deepEqual([...registry], [["web_search", "other.ts"]]);
  registry.clear();

  const profile = readFileSync(new URL("agents/researcher.md", import.meta.url), "utf8");
  const allowlist = profile.match(/^tools: (.+)$/m)![1].split(", ");
  assert.deepEqual(allowlist, ["web_search", "source_check", "fetch_content", "get_search_content", "read", "grep", "find", "ls"]);
  start();
  start();
  assert.deepEqual([...registry], allowlist.slice(0, 4).map((tool) => [tool, entry]));
  assert.deepEqual(warnings, []);

  registry.clear();
  const legacy = join(agentDir, "extensions/web-search/index.ts");
  mkdirSync(dirname(legacy), { recursive: true });
  writeFileSync(legacy, "");
  start();
  assert.match(warnings.pop()!, /takes precedence/);
  assert.equal(registry.size, 0);
  process.env.PI_SUBAGENT_NAME = "worker";
  start();
  assert.deepEqual(warnings, []);
});

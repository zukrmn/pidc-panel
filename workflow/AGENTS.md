# Pi workflow

In the main Pi session, route ordinary research, current external information, user-linked sources, and source checks to the `subagent` tool with `agent: "researcher"` and a focused `task` that asks for primary sources and citations. Use the tool on normal prompts without waiting for a slash command. Wait for the handoff result before reporting findings. Do not send private text to web providers.

If delegation is unavailable, fails, or returns without verifying the requested sources, say what could not be verified. Do not claim a handoff happened or silently fall back to main-session web tools.

In the main session, use `scout` for substantial read-only local discovery, `worker` for clearly scoped implementation, and `reviewer` for independent verification when useful. Do trivial work directly. Subagents must stay within their assigned role, never spawn themselves, and only delegate when their scope explicitly allows it. With this setup, send web research needed by a restricted child back to the main session.

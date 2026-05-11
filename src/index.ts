/**
 * @paca-ai/plugin-sdk-mcp — public API
 *
 * Use this package to build MCP tool extensions for Paca plugins.
 *
 * Quick start:
 * ```ts
 * import type { PluginMCPEntry } from "@paca-ai/plugin-sdk-mcp";
 * import { PluginAPIClient } from "@paca-ai/plugin-sdk-mcp";
 *
 * const entry: PluginMCPEntry = {
 *   tools: [...],
 *   async handleToolCall(name, args, context) {
 *     const api = new PluginAPIClient(context);
 *     // …
 *   },
 * };
 *
 * export default entry;
 * ```
 */

// ── API Client ────────────────────────────────────────────────────────────────
export { PluginAPIClient } from "./client.js";

// ── Types ─────────────────────────────────────────────────────────────────────
export type {
	InstalledPlugin,
	PluginMCPContext,
	PluginMCPEntry,
	PluginToolResult,
	Tool,
	ToolResultContent,
} from "./types.js";

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Build a successful text tool result.
 *
 * @example
 * ```ts
 * return textResult(JSON.stringify(items, null, 2));
 * ```
 */
export function textResult(text: string) {
	return { content: [{ type: "text" as const, text }] };
}

/**
 * Build an error tool result.
 *
 * @example
 * ```ts
 * return errorResult("Item not found");
 * ```
 */
export function errorResult(message: string) {
	return {
		content: [{ type: "text" as const, text: message }],
		isError: true,
	};
}

/**
 * Types for the Paca MCP plugin SDK.
 *
 * Plugin MCP modules must export a default value conforming to
 * {@link PluginMCPEntry}.  The Paca MCP server loads every enabled plugin's
 * `mcp.remoteEntryUrl` at startup, collects all tools, and routes incoming
 * tool calls to the appropriate plugin handler.
 */

import type { Tool } from "@modelcontextprotocol/sdk/types.js";

// ── Re-exports ────────────────────────────────────────────────────────────────

export type { Tool } from "@modelcontextprotocol/sdk/types.js";

// ── Plugin entry contract ─────────────────────────────────────────────────────

/**
 * The shape that every plugin's MCP entry module must export as its
 * **default export**.
 *
 * @example
 * ```ts
 * import type { PluginMCPEntry } from "@paca-ai/plugin-sdk-mcp";
 *
 * const entry: PluginMCPEntry = {
 *   tools: [
 *     {
 *       name: "checklist_list_items",
 *       description: "List checklist items for a task.",
 *       inputSchema: {
 *         type: "object",
 *         properties: {
 *           project_id: { type: "string" },
 *           task_id: { type: "string" },
 *         },
 *         required: ["project_id", "task_id"],
 *       },
 *     },
 *   ],
 *   async handleToolCall(name, args, context) {
 *     const api = new PluginAPIClient(context);
 *     // …
 *   },
 * };
 *
 * export default entry;
 * ```
 */
export interface PluginMCPEntry {
	/**
	 * Full MCP tool definitions provided by this plugin.
	 * Names must be unique across all enabled plugins; prefer prefixing with a
	 * short plugin identifier (e.g. `"checklist_"`) to avoid collisions.
	 */
	tools: Tool[];

	/**
	 * Handle a tool call routed to this plugin.
	 *
	 * The host calls this only when `name` matches one of the tools declared in
	 * {@link PluginMCPEntry.tools}.  Throw (or return an `isError: true`
	 * response) to surface errors to the AI client.
	 *
	 * @param name - Tool name as declared in `tools`.
	 * @param args - Arguments supplied by the AI client (already validated
	 *   against the tool's `inputSchema` by the host).
	 * @param context - Runtime context injected by the Paca MCP host.
	 */
	handleToolCall(
		name: string,
		args: Record<string, unknown>,
		context: PluginMCPContext,
	): Promise<PluginToolResult>;
}

// ── Context ───────────────────────────────────────────────────────────────────

/**
 * Runtime context injected by the Paca MCP host into every
 * {@link PluginMCPEntry.handleToolCall} call.
 */
export interface PluginMCPContext {
	/** Reverse-DNS plugin identifier, e.g. `"com.paca.checklist"`. */
	pluginId: string;

	/** Base URL of the Paca API, e.g. `"http://localhost:8080"`. */
	baseURL: string;

	/** Paca API key used to authenticate requests. */
	apiKey: string;
}

// ── Tool result ───────────────────────────────────────────────────────────────

/** Content block returned in a tool result. */
export type ToolResultContent =
	| { type: "text"; text: string }
	| { type: "image"; data: string; mimeType: string }
	| { type: "resource"; resource: { uri: string; text?: string; mimeType?: string } };

/**
 * The value returned by {@link PluginMCPEntry.handleToolCall}.
 * Mirrors the MCP `CallToolResult` shape.
 */
export interface PluginToolResult {
	content: ToolResultContent[];
	/** Set to `true` to signal a tool execution error to the AI client. */
	isError?: boolean;
}

// ── Installed plugin info (as returned by GET /api/v1/plugins) ───────────────

/**
 * Minimal plugin record returned by `GET /api/v1/plugins`.
 * Only the fields relevant to MCP loading are declared here.
 */
export interface InstalledPlugin {
	id: string;
	name: string;
	version: string;
	enabled: boolean;
	manifest: {
		mcp?: {
			/** URL to the plugin's MCP entry module (Node.js-compatible ESM). */
			remoteEntryUrl: string;
		};
	};
}

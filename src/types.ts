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

	/**
	 * Optional: contribute additional text to the response of **any** core
	 * Paca tool call (not just tools this plugin owns) — e.g. attach a
	 * "linked branches" section to `get_task`, or a note to `list_sprints`.
	 *
	 * Called once per loaded plugin after every successful core tool call.
	 * Switch on `toolId` to decide what — if anything — to contribute; return
	 * `null` (or `undefined`) for tools/args the plugin has nothing to add
	 * for, so the host omits the section instead of rendering empty
	 * boilerplate on every call.
	 *
	 * Errors are caught and logged by the host; a failing plugin cannot
	 * blank out the rest of the response, so this does not need its own
	 * try/catch purely for that purpose.
	 *
	 * @param toolId - The core tool's name, e.g. `"get_task"`,
	 *   `"list_tasks"`, `"get_project"`. See `ALL_TOOLS.md` in `apps/mcp`
	 *   for the full list of core tool names and their argument shapes.
	 * @param args - The raw arguments the AI client passed for this call
	 *   (same shape the tool itself receives — not necessarily containing
	 *   every ID your plugin needs; e.g. `get_task_by_number` has no
	 *   `taskId`, only `taskNumber`).
	 *
	 * @example
	 * ```ts
	 * async getToolContext(toolId, args, context) {
	 *   if (toolId !== "get_task") return null;
	 *   const { projectId, taskId } = args as { projectId: string; taskId: string };
	 *   const api = new PluginAPIClient(context);
	 *   const items = await api.pluginGet<Item[]>(
	 *     `projects/${projectId}/tasks/${taskId}/items`,
	 *   );
	 *   if (items.length === 0) return null;
	 *   return `## My Plugin\n\n${items.map((i) => `- ${i.title}`).join("\n")}`;
	 * }
	 * ```
	 */
	getToolContext?(
		toolId: string,
		args: Record<string, unknown>,
		context: PluginMCPContext,
	): Promise<string | null | undefined>;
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
			/**
			 * Core tool IDs (e.g. `"get_task"`) this plugin's `getToolContext`
			 * can contribute to. The host only invokes `getToolContext` for
			 * plugins that declare the tool here — implementing the method
			 * without declaring it here means it is never called.
			 */
			toolContextHooks?: string[];
		};
	};
}

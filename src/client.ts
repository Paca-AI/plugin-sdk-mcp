/**
 * PluginAPIClient — scoped HTTP client for Paca plugin MCP tools.
 *
 * Construct one instance per tool call using the {@link PluginMCPContext}
 * injected by the host.  All requests are automatically authenticated and
 * scoped to the plugin's own API namespace.
 */

import type { PluginMCPContext } from "./types.js";

// ── Response envelope ─────────────────────────────────────────────────────────

interface SuccessEnvelope<T> {
	success: true;
	data: T;
}

interface ErrorEnvelope {
	success: false;
	error: string;
	error_code: string;
}

type ApiEnvelope<T> = SuccessEnvelope<T> | ErrorEnvelope;

// ── Client ────────────────────────────────────────────────────────────────────

/**
 * HTTP client scoped to `/api/v1/plugins/{pluginId}/`.
 *
 * Use the `pluginGet`, `pluginPost`, `pluginPatch`, and `pluginDelete`
 * helpers to call your plugin's own backend routes.  Use the core helpers
 * (`getProject`, `listTasks`, etc.) to read standard Paca data.
 *
 * @example
 * ```ts
 * const api = new PluginAPIClient(context);
 * const items = await api.pluginGet<ChecklistItem[]>(
 *   `projects/${projectId}/tasks/${taskId}/items`,
 * );
 * ```
 */
export class PluginAPIClient {
	private readonly baseURL: string;
	private readonly apiKey: string;
	private readonly pluginId: string;

	constructor(context: PluginMCPContext) {
		this.baseURL = context.baseURL.replace(/\/$/, "");
		this.apiKey = context.apiKey;
		this.pluginId = context.pluginId;
	}

	// ── Plugin route helpers ────────────────────────────────────────────────

	/**
	 * Call a `GET` route registered by this plugin.
	 * `path` is relative to `/api/v1/plugins/{pluginId}/`.
	 *
	 * @example
	 * ```ts
	 * const result = await api.pluginGet<Item[]>("projects/123/tasks/456/items");
	 * ```
	 */
	async pluginGet<T>(path: string): Promise<T> {
		return this.request<T>("GET", this.pluginPath(path));
	}

	/**
	 * Call a `POST` route registered by this plugin.
	 */
	async pluginPost<T>(path: string, body: unknown): Promise<T> {
		return this.request<T>("POST", this.pluginPath(path), body);
	}

	/**
	 * Call a `PATCH` route registered by this plugin.
	 */
	async pluginPatch<T>(path: string, body: unknown): Promise<T> {
		return this.request<T>("PATCH", this.pluginPath(path), body);
	}

	/**
	 * Call a `DELETE` route registered by this plugin.
	 */
	async pluginDelete(path: string): Promise<void> {
		await this.request<void>("DELETE", this.pluginPath(path));
	}

	// ── Core read-only helpers ──────────────────────────────────────────────

	/**
	 * Fetch a core Paca API resource by absolute path segment
	 * (relative to the API base URL, without leading slash).
	 *
	 * @example
	 * ```ts
	 * const project = await api.coreGet<Project>("projects/abc-123");
	 * ```
	 */
	async coreGet<T>(path: string): Promise<T> {
		return this.request<T>("GET", `/api/v1/${path.replace(/^\//, "")}`);
	}

	// ── Internals ───────────────────────────────────────────────────────────

	private pluginPath(path: string): string {
		return `/api/v1/plugins/${this.pluginId}/${path.replace(/^\//, "")}`;
	}

	private async request<T>(
		method: string,
		path: string,
		body?: unknown,
	): Promise<T> {
		const url = `${this.baseURL}${path}`;
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			"X-API-Key": this.apiKey,
		};

		const options: RequestInit = { method, headers };
		if (body !== undefined) {
			options.body = JSON.stringify(body);
		}

		const response = await fetch(url, options);

		if (!response.ok) {
			const text = await response.text();
			throw new Error(
				`Paca API error ${response.status} ${response.statusText}: ${text}`,
			);
		}

		// Void responses (e.g. 204 No Content)
		if (response.status === 204) {
			return undefined as unknown as T;
		}

		const json = (await response.json()) as ApiEnvelope<T>;

		if (json && typeof json === "object" && "success" in json) {
			if (json.success) {
				return (json as SuccessEnvelope<T>).data;
			}
			const err = json as ErrorEnvelope;
			throw new Error(`Paca API error [${err.error_code}]: ${err.error}`);
		}

		// Fallback for non-envelope responses
		return json as unknown as T;
	}
}
